import {test,expect} from './helpers';
import type {Page} from '@playwright/test';

async function boot(page:Page,variant='A'){
  await page.addInitScript(()=>{window.requestAnimationFrame=()=>0;window.cancelAnimationFrame=()=>{};});
  await page.goto(`/?debug=boundary&boundary=${variant}&seed=42`);
  await page.waitForFunction(()=>!!window.spaceRunner,null,{polling:50});await page.locator('#launch').click();
}
async function frames(page:Page,n:number){await page.evaluate(n=>{const g=window.spaceRunner as any;for(let i=0;i<n;i++){g.loop.update(1/120);g.loop.update(1/120);g.loop.render(1/60);}},n);}
const response=(page:Page)=>page.evaluate(()=>{const g=window.spaceRunner as any,r=g.world.boundaries.experiment;return{variant:r.variant,intensity:[...r.response.intensity],contact:[...r.response.contact],age:[...r.response.age],state:g.model.state,ship:{...g.model.ship},camera:g.world.flightCamera.mode,source:g.model.field.experiment.version,programs:g.world.renderer.info.programs.length,memory:{...g.world.renderer.info.memory}};});

test('default A, real directional input, live switches and corner proximity retain simulation/resources',async({page})=>{
  await boot(page);await frames(page,1);const a=await response(page);expect(a.variant).toBe('A');expect(a.intensity).toEqual([0,0,0,0]);
  expect(a.camera).toBe('hybrid-chase');expect(a.source).toBe('integrated-playable-v1');
  await page.locator('#boundary-comparison summary').click();
  const before=await page.evaluate(()=>JSON.stringify(window.spaceRunner!.model));
  await page.locator('[data-boundary=B]').click();await page.keyboard.down('ArrowLeft');await page.keyboard.down('ArrowUp');await frames(page,100);
  await page.keyboard.up('ArrowLeft');await page.keyboard.up('ArrowUp');
  const b=await response(page);expect(b.ship.x).toBe(-6);expect(b.ship.y).toBe(3.6);expect(b.intensity[0]).toBeGreaterThan(.99);expect(b.intensity[3]).toBeGreaterThan(.99);expect(b.intensity[1]).toBe(0);expect(b.intensity[2]).toBe(0);
  const frozen=await page.evaluate(()=>JSON.stringify(window.spaceRunner!.model));
  for(let i=0;i<10;i++){await page.locator(`[data-boundary=${i%2?'B':'A'}]`).click();await page.evaluate(()=>{const g=window.spaceRunner!;g.world.render(g.model,0);});}
  expect(await page.evaluate(()=>JSON.stringify(window.spaceRunner!.model))).toBe(frozen);expect(frozen).not.toBe(before);
  const after=await response(page);expect(after.memory).toEqual(b.memory);expect(after.programs).toBe(b.programs);
});

test('pause/resume, retreat, natural game over and ten UI restarts clear transient feedback',async({page})=>{
  await boot(page,'B');await page.keyboard.down('ArrowRight');await frames(page,72);await page.keyboard.up('ArrowRight');
  await page.locator('#pause').click();const paused=await response(page);await frames(page,60);expect(await response(page)).toEqual(paused);
  await page.locator('#resume').click();await page.keyboard.down('ArrowLeft');await frames(page,60);await page.keyboard.up('ArrowLeft');
  await frames(page,12); // Let the documented 160ms release settle after leaving the 2.4m band.
  expect((await response(page)).intensity[1]).toBeLessThan(.01);
  // Ordinary unsteered input reaches real generated hazards and the real end path.
  await page.evaluate(()=>{const g=window.spaceRunner as any,draw=g.world.renderer.render;g.world.renderer.render=()=>{};for(let i=0;i<18000&&g.model.state==='PLAYING';i++){g.loop.update(1/120);g.loop.update(1/120);g.loop.render(1/60);}g.world.renderer.render=draw;g.loop.render(0);});
  expect((await response(page)).state).toBe('GAME_OVER');expect((await response(page)).intensity).toEqual([0,0,0,0]);expect((await response(page)).contact).toEqual([0,0,0,0]);
  await page.evaluate(()=>{const g=window.spaceRunner as any;for(let i=0;i<150;i++)g.loop.render(1/60);});await page.locator('#replay').click();
  const memories=[];for(let i=0;i<10;i++){await page.keyboard.down('ArrowRight');await frames(page,72);await page.keyboard.up('ArrowRight');await page.locator('#pause').click();await page.locator('#restart-pause').click();await frames(page,1);const r=await response(page);expect(r.variant).toBe('B');expect(r.intensity).toEqual([0,0,0,0]);expect(r.contact).toEqual([0,0,0,0]);memories.push(r.memory);}
  expect(memories.every(m=>JSON.stringify(m)===JSON.stringify(memories[0]))).toBe(true);
});

test('portrait low quality and live reduced motion keep static directional feedback',async({page})=>{
  await page.setViewportSize({width:360,height:800});await page.emulateMedia({reducedMotion:'reduce'});await boot(page,'B');
  await page.keyboard.down('ArrowDown');await frames(page,90);await page.keyboard.up('ArrowDown');
  const r=await response(page);expect(r.intensity[2]).toBeGreaterThan(.99);expect(r.contact).toEqual([0,0,0,0]);
  expect(await page.evaluate(()=>{const w=window.spaceRunner!.world as any;return{scale:w.boundaries.field.material.uniforms.reactiveScale.value,segments:w.boundaries.field.activeSegments,reduced:w.quality.reducedMotion};})).toEqual({scale:.78,segments:expect.any(Number),reduced:true});
  await page.locator('#pause').click();const paused=await response(page);await frames(page,30);expect(await response(page)).toEqual(paused);
});

test('production ignores experimental query and contains no selector or reactive shader',async({page})=>{
  await page.goto('http://127.0.0.1:4173/?debug=boundary&boundary=B&seed=42');await page.locator('#launch').click();
  expect(await page.evaluate(()=>window.spaceRunner)).toBeUndefined();await expect(page.locator('#boundary-comparison')).toHaveCount(0);
  const scripts=await page.locator('script[type=module][src]').evaluateAll(nodes=>nodes.map(n=>(n as HTMLScriptElement).src));
  for(const url of scripts){const source=await (await page.request.get(url)).text();for(const marker of ['reactiveEnabled','reactiveProximity','boundary-comparison','DEV · Boundary'])expect(source).not.toContain(marker);}
});
