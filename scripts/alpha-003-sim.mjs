import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { PerspectiveCamera, Vector3 } from 'three';
import { certifiedInput } from '../tests/fixtures/fragment-flight.ts';

const [tree = '.', output = '.cache/alpha-003/sim.json', duration = '930', ...requests] = process.argv.slice(2);
const { IntegratedModel } = await import(pathToFileURL(resolve(tree, 'src/integrated/model.ts')));
const { FlightCamera, CAMERA } = await import(pathToFileURL(resolve(tree, 'src/camera/flight-camera.ts')));
const scenarios = (requests.length ? requests : ['42:standard', '42:bastion', '42:specter']).map(request => {
  const [seed, ship = 'standard', pilot = 'certificate'] = request.split(':');
  return { seed: Number(seed), ship, pilot };
});
const step = 1 / 120;
const neutral = { x: 0, y: 0 };
const family = hazard => hazard.kind === 9 ? 'mine' : hazard.kind >= 4 ? 'station'
  : hazard.visualVariant >= 3 ? 'metal' : 'rock';
const band = time => time >= 360 ? 2 : time >= 180 ? 1 : 0;
const blank = () => ({ seconds: 0, meters: 0, rows: 0, committed: 0, omitted: 0, uncertifiedOmissions: 0, blocked: 0, safe: 0, mixed: 0, mixedAheadFrames: 0,
  families: { rock: 0, metal: 0, mine: 0, station: 0 }, pacing: { regular: 0, rising: 0, high: 0, recovery: 0 },
  chosenFamilies: {}, warnings: [], decisions: [], far: { empty: 0, longest: 0 }, near: { empty: 0, longest: 0 },
  rocks: { empty: 0, longest: 0 }, projected: [], shards: 0, collected: 0, hit: 0, speedMax: 0, peakSlotCount: 0 });

async function run(scenario) {
  const initialWall = performance.now();
  const stopSteeringAt = scenario.pilot === 'neutral' ? 0
    : scenario.pilot.startsWith('neutral@') ? Number(scenario.pilot.slice(8)) : Infinity;
  const model = new IntegratedModel();
  const camera = new PerspectiveCamera(CAMERA.fov, 1280 / 720, CAMERA.near, CAMERA.far);
  const flightCamera = new FlightCamera(camera);
  flightCamera.setMode('hybrid-chase'); flightCamera.resize(1280, 720); flightCamera.reset();
  const projected = new Vector3(), view = new Vector3();
  const bands = [blank(), blank(), blank()];
  const trace = [], transitions = [], fatal = [];
  const digest = createHash('sha256');
  let last, current, lastDecision = 0, lastInput = { x: 0, y: 0 }, priorPlaced = 0;
  const gaps = { far: 0, near: 0, rocks: 0 };
  model.events.subscribe(event => {
    const row = bands[band(event.payload.elapsed)];
    if (event.type === 'game.phaseChanged' && event.payload.scope === 'sector') transitions.push(event.payload);
    if (event.type === 'player.damage') row.hit++;
    if (event.type === 'collectible.collected') row.collected += event.payload.reward;
    if (event.type === 'run.ended') fatal.push(event.payload);
  });
  model.ready(); model.start(scenario.seed, scenario.ship); model.events.flush();
  for (let frame = 0; frame < Number(duration) * 60 && model.state === 'PLAYING'; frame++) {
    const before = model.distance;
    model.beginPlanningFrame();
    for (let tick = 0; tick < 2 && model.state === 'PLAYING'; tick++) {
      const input = model.elapsed >= stopSteeringAt ? neutral : certifiedInput(model);
      model.step(step, input);
      model.events.flush();
      const index = band(model.elapsed);
      const sample = bands[index];
      if (current !== index) {
        gaps.far = gaps.near = gaps.rocks = 0;
        lastDecision = model.elapsed;
        current = index;
      }
      sample.seconds += step;
      const moved = Math.hypot(input.x, input.y) > .25;
      const changed = Math.hypot(input.x - lastInput.x, input.y - lastInput.y) >= .9;
      if (moved && changed && model.elapsed - lastDecision >= .45) {
        sample.decisions.push(model.elapsed - lastDecision); lastDecision = model.elapsed;
      }
      lastInput = input;
      const placed = model.fragments.stats.placed;
      sample.shards += placed - priorPlaced;
      priorPlaced = placed;
      const outcome = model.field.lastOutcome;
      if (outcome && outcome !== last) {
        last = outcome;
        sample.rows++;
        sample.pacing[outcome.section.pacing]++;
        const hazards = outcome.status === 'committed' ? outcome.transaction.hazards : [];
        const name = outcome.section.encounter ?? outcome.section.family;
        sample.chosenFamilies[name] = (sample.chosenFamilies[name] ?? 0) + 1;
        if (outcome.status === 'committed') sample.committed++;
        if (outcome.status.startsWith('omitted-')) sample.omitted++;
        if (outcome.status === 'omitted-uncertified') sample.uncertifiedOmissions++;
        if (outcome.status === 'blocked') sample.blocked++;
        if (outcome.witness) sample.safe++;
        const types = new Set(hazards.map(family));
        if (types.size >= 2) sample.mixed++;
        for (const hazard of hazards) sample.families[family(hazard)]++;
        if (hazards.length) sample.warnings.push(Math.min(...hazards.map(h => h.passDistance - h.radius - .57 - model.distance)) / model.speed);
        const decision = [frame, outcome.status, outcome.section.pacing, outcome.transaction, outcome.witness?.hash];
        digest.update(JSON.stringify(decision));
        trace.push({ seconds: model.elapsed, d: model.distance, sector: index + 1, status: outcome.status, pacing: outcome.section.pacing,
          selected: name, counts: [...types], count: hazards.length, witness: outcome.witness?.hash, reason: outcome.reason });
      }
      if (model.field.fault) throw new Error(`${scenario.seed}/${scenario.ship} at ${model.elapsed}s: ${model.field.fault}`);
    }
    model.finishPlanningFrame(1 / 60);
    const sample = bands[current];
    sample.meters += model.distance - before;
    sample.speedMax = Math.max(sample.speedMax, model.speed);
    const slots = model.field.slots.filter(hazard => hazard.active && hazard.planned);
    sample.peakSlotCount = Math.max(sample.peakSlotCount, slots.length);
    const approach = slots.filter(hazard => hazard.z <= 0 && hazard.z >= -85);
    if (frame % 12 === 0) {
      flightCamera.update(model.ship.x, model.ship.y, model.elapsed, 0, 1 / 60);
      camera.updateMatrixWorld();
      const seen = { rock: 0, metal: 0, mine: 0, station: 0 };
      for (const hazard of approach) {
        const depth = -view.set(hazard.x, hazard.y, hazard.z).applyMatrix4(camera.matrixWorldInverse).z;
        projected.set(hazard.x, hazard.y, hazard.z).project(camera);
        if (depth < .1 || Math.abs(projected.x) > 1 || Math.abs(projected.y) > 1
          || hazard.radius * camera.projectionMatrix.elements[5] / depth * 360 < 3) continue;
        seen[family(hazard.planned)]++;
      }
      sample.projected.push([model.elapsed, seen.rock, seen.metal, seen.mine, seen.station]);
    }
    if (new Set(approach.map(hazard => family(hazard.planned))).size >= 2) sample.mixedAheadFrames++;
    const presence = { far: approach.length > 0, near: approach.some(h => h.z >= -30), rocks: approach.some(h => family(h.planned) === 'rock') };
    for (const [key, seen] of Object.entries(presence)) {
      gaps[key] = seen ? 0 : gaps[key] + 1 / 60;
      if (!seen) sample[key].empty += 1 / 60;
      sample[key].longest = Math.max(sample[key].longest, gaps[key]);
    }
    if (frame % 3600 === 3599) console.log(scenario.seed, scenario.ship, Math.round(model.elapsed), model.hull, model.field.committed, model.field.omitted);
  }
  const result = { scenario, simulatedSeconds: model.elapsed, distance: model.distance, hull: model.hull, fatal, transitions,
    phaseUses: 0, state: model.state, wallSeconds: (performance.now() - initialWall) / 1000, hash: digest.digest('hex'), bands, trace };
  model.dispose();
  if (stopSteeringAt === Infinity) assert.equal(result.state, 'PLAYING', JSON.stringify({ scenario, fatal }));
  return result;
}

await mkdir(dirname(output), { recursive: true });
const runs = [];
for (const scenario of scenarios) {
  runs.push(await run(scenario));
  await writeFile(output, JSON.stringify({ tree, targetSeconds: Number(duration), runs }, null, 2) + '\n');
}
