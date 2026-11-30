import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { IntegratedModel } from '../src/integrated/model.ts';
import { TelemetryCollector } from '../src/telemetry/collector.ts';
import { observeFlight, positionOf } from '../src/telemetry/observe.ts';
import { analyzeTelemetry, readTelemetry } from '../src/telemetry/analysis.ts';
import { certifiedInput } from '../tests/fixtures/fragment-flight.ts';

const [base = '.cache/alpha-004/base', output = '.cache/alpha-004/model'] = process.argv.slice(2);
const { IntegratedModel: Baseline } = await import(pathToFileURL(resolve(base, 'src/integrated/model.ts')));
await mkdir(output, { recursive: true });
const step = 1 / 120;

function flight(Model, shipId, seconds, seed, telemetry) {
  const model = new Model();
  const observer = new AbortController();
  const collector = telemetry ? new TelemetryCollector() : undefined;
  const actions = collector && observeFlight(model, collector, observer.signal);
  const events = createHash('sha256'), snapshots = createHash('sha256');
  const stop = model.events.subscribe(event => events.update(JSON.stringify(event)));
  let activations = 0, latest, publications = 0, frames = 0;
  model.ready(); model.start(seed, shipId); model.events.flush();
  for (let tick = 0; tick < seconds * 120; tick += 2) {
    if (model.state !== 'PLAYING') break;
    if (shipId === 'specter' && tick % (44 * 120) === 120 && model.activatePhase()) {
      activations++;
      actions?.phaseActivated();
    }
    model.beginPlanningFrame();
    for (let n = 0; n < 2; n++) {
      model.step(step, certifiedInput(model));
      model.events.flush();
      actions?.finishEndedRun();
    }
    model.finishPlanningFrame(1 / 60);
    const outcome = model.field.lastOutcome;
    if (outcome && outcome !== latest) {
      latest = outcome; publications++;
      snapshots.update(JSON.stringify([outcome.status, outcome.transaction, outcome.witness?.hash]));
    }
    snapshots.update(JSON.stringify([model.state, model.elapsed, model.distance, model.sector, model.hull,
      model.ship.x, model.ship.y, model.ship.vx, model.ship.vy, model.invulnerability, model.phaseCooldown,
      model.fragments.count, model.hitSerial, model.field.fault]));
    assert.equal(model.field.fault, undefined);
    if (++frames % 3600 === 0) console.log(telemetry ? 'telemetry' : 'base', shipId, Math.round(model.elapsed), model.hull, publications);
  }
  const result = { activeTimeSec: model.elapsed, distance: model.distance, hull: model.hull, shardCount: model.fragments.count,
    sector: model.sector, state: model.state, publications, activations, stateHash: snapshots.digest('hex'), eventHash: events.digest('hex') };
  const data = collector?.snapshot({ modelRun: model.runId, position: positionOf(model) });
  observer.abort(); stop(); model.dispose();
  assert.equal(result.state, 'PLAYING');
  return { result, data };
}

const summary = [];
for (const [ship, seconds, seed] of [['standard', 915, 42], ['bastion', 660, 42], ['specter', 660, 42]]) {
  const baseline = flight(Baseline, ship, seconds, seed, false);
  const final = flight(IntegratedModel, ship, seconds, seed, true);
  assert.deepEqual(final.result, baseline.result);
  const data = readTelemetry(final.data);
  assert.equal(data.runs[0].phaseActivations, final.result.activations);
  assert.equal(data.runs[0].activeTimeSec, final.result.activeTimeSec);
  assert.equal(data.runs[0].shardsCollected, final.result.shardCount);
  assert.deepEqual(data.runs[0].sectors.map(visit => [visit.sector, Math.round(visit.activeTimeSec)]), [[1, 0], [2, 180], [3, 360]]);
  assert.equal(data.runs[0].runEndReason, undefined);
  await writeFile(join(output, `${ship}-sim-session.json`), JSON.stringify(data, null, 2) + '\n');
  summary.push({ ship, seed, ...final.result, events: data.events.length, jsonBytes: Buffer.byteLength(JSON.stringify(data)),
    analysis: analyzeTelemetry(data), exactBaselineStateAndEvents: true });
  await writeFile(join(output, 'determinism.json'), JSON.stringify(summary, null, 2) + '\n');
}

const log = new TelemetryCollector();
globalThis.gc?.();
const heapBefore = process.memoryUsage().heapUsed;
const times = [];
for (let run = 1; run <= 12000; run++) {
  const start = process.hrtime.bigint();
  log.start(run, 'standard');
  log.end(run, { sector: 1, activeTimeSec: 1, distance: 20 }, 0, 'restarted');
  times.push(Number(process.hrtime.bigint() - start) / 1000);
}
const ordered = times.sort((a, b) => a - b);
globalThis.gc?.();
const heapAfter = process.memoryUsage().heapUsed;
const stress = readTelemetry(log.snapshot());
assert.equal(stress.events.length, 2048);
assert.equal(stress.runs.length, 128);
await writeFile(join(output, 'buffer-stress.json'), JSON.stringify({
  runs: stress.session.runsStarted, events: stress.session.eventsRecorded, retainedRuns: stress.runs.length,
  retainedEvents: stress.events.length, discardedRuns: stress.session.runsDiscarded, discardedEvents: stress.session.eventsDiscarded,
  jsonBytes: Buffer.byteLength(JSON.stringify(stress)), heapBefore, heapAfter, gcAvailable: !!globalThis.gc,
  medianThreeEventsUs: ordered[Math.floor(ordered.length / 2)], p95ThreeEventsUs: ordered[Math.floor(.95 * ordered.length)],
}, null, 2) + '\n');
