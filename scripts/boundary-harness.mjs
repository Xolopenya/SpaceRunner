import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
// Playwright resolves its recorder path at import, before any page is created.
if(!process.env.PLAYWRIGHT_BROWSERS_PATH&&existsSync('.cache/playwright/ffmpeg-1013/ffmpeg-win64.exe'))process.env.PLAYWRIGHT_BROWSERS_PATH=resolve('.cache/playwright');
const { chromium }=await import('@playwright/test');

export const directory = '.cache/review/FEEDBACK-001D-E';
export const media = `${directory}/media`;
export const hash = value => createHash('sha256').update(typeof value === 'string' || Buffer.isBuffer(value) ? value : JSON.stringify(value)).digest('hex');
export const scenarios = [
  ['center',0,0,120], ['left',-1,0,144], ['right',1,0,144],
  ['upper',0,1,96], ['lower',0,-1,96],
  ['corner-lower-left',-1,-1,192], ['corner-upper-left',-1,1,192],
  ['corner-lower-right',1,-1,192], ['corner-upper-right',1,1,192],
];
export async function startBrowser() {
  await mkdir(media,{recursive:true});
  return chromium.launch({channel:'chrome',headless:true});
}
export async function open(browser, {viewport={width:1280,height:720}, baseline=false, variant='A', reduced=false, video=false, seed=42}={}) {
  const context=await browser.newContext({viewport, reducedMotion:reduced?'reduce':'no-preference',
    ...(Math.min(viewport.width,viewport.height)<600 ? {isMobile:true,hasTouch:true,deviceScaleFactor:1}:{}),
    ...(video?{recordVideo:{dir:`${directory}/video-raw`,size:viewport}}:{})});
  const page=await context.newPage(),errors=[];
  page.setDefaultTimeout(120000);
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  page.on('requestfailed',r=>errors.push(`${r.url()}: ${r.failure()?.errorText}`));
  await page.addInitScript(()=>{
    window.nativeRAF=requestAnimationFrame.bind(window);
    window.requestAnimationFrame=()=>0;window.cancelAnimationFrame=()=>{};
  });
  await page.goto(`http://127.0.0.1:5173/?debug=${baseline?'integrated':'boundary'}&boundary=${variant}&seed=${seed}&tutorial=0`);
  await page.waitForFunction(()=>!!window.spaceRunner,null,{polling:50});
  await page.locator('#launch').click();
  await page.evaluate(()=>{
    const g=window.spaceRunner;g.loop.stop();
    document.querySelector('#boundary-comparison')?.setAttribute('hidden','');
    window.boundaryTick=0;
    // Exclude wall-clock profiling values, never simulation/publication state.
    const timing=new Set(['ms','maxMs','preparationMs','schedulerMs','maxChunkMs']);
    window.boundaryState=()=>JSON.stringify(g.model,(key,value)=>timing.has(key)?undefined:value);
    window.boundaryStep=(input={x:0,y:0})=>{
      // The ordinary GameLoop callbacks retain planning, event, feedback and UI ownership.
      for(let i=0;i<2;i++){
        const axis=typeof input==='function'?input():input;
        g.input.touch.x=axis.x;g.input.touch.y=axis.y;g.loop.update(1/120);
      }
      g.loop.render(1/60);
      window.boundaryTick+=2;
    };
  });
  return {context,page,errors};
}
export async function advance(page, frames, input={x:0,y:0}, live=false) {
  return page.evaluate(({frames,input,live})=>new Promise(resolve=>{
    const g=window.spaceRunner,draw=g.world.renderer.render;
    if(!live)g.world.renderer.render=()=>{};
    if(!live){for(let i=0;i<frames;i++)window.boundaryStep(input);g.world.renderer.render=draw;g.world.render(g.model,0);resolve();return;}
    let count=0;
    const frame=()=>{
      window.boundaryStep(input);count++;
      if(count<frames){if(live)window.nativeRAF(frame);else frame();}
      else{g.world.renderer.render=draw;g.world.render(g.model,0);resolve();}
    };frame();
  }),{frames,input,live});
}
export async function snapshot(page,path) {
  const state=await page.evaluate(()=>{
    const g=window.spaceRunner,w=g.world;
    return {model:window.boundaryState(),camera:{position:w.camera.position.toArray(),quaternion:w.camera.quaternion.toArray(),projection:w.camera.projectionMatrix.toArray()},
      bank:w.ship.rotation.toArray(),tick:window.boundaryTick,calls:w.renderer.info.render.calls,memory:{...w.renderer.info.memory},programs:w.renderer.info.programs.length,
      uniforms:w.boundaries.field.material.uniforms};
  });
  const png=await page.screenshot({path});
  return {path,stateHash:hash(state.model),cameraHash:hash(state.camera),pngHash:hash(png),...state,model:undefined};
}
if(process.argv.includes('--baseline')) {
  const browser=await startBrowser(),receipts=[];
  try {
    for(const [name,x,y,ticks] of scenarios.slice(0,6)) {
      const {context,page,errors}=await open(browser,{baseline:true});
      await advance(page,ticks/2,{x,y});
      receipts.push({name,...await snapshot(page,`${media}/baseline-${name}.png`)});
      assert.deepEqual(errors,[]);await context.close();
    }
    await writeFile(`${directory}/baseline.json`,JSON.stringify({browser:browser.version(),receipts},null,2));
    console.log(`Baseline: ${receipts.length} real screenshots captured`);
  }finally{await browser.close();}
}
