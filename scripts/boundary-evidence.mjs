import assert from 'node:assert/strict';
import { readFile, writeFile, copyFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { startBrowser,open,advance,snapshot,directory,media,hash,scenarios } from './boundary-harness.mjs';
if(!process.env.PLAYWRIGHT_BROWSERS_PATH&&existsSync('.cache/playwright/ffmpeg-1013/ffmpeg-win64.exe'))process.env.PLAYWRIGHT_BROWSERS_PATH=resolve('.cache/playwright');
const browser=await startBrowser(),receipts=[],allErrors=[];
const viewports=[[1920,1080],[1366,768],[1280,720],[1024,600],[390,844],[360,800],[932,430],[768,1024]];
async function pair(page,name){
  const before=await page.evaluate(()=>window.boundaryState());
  // Toggle only the branch uniform for two frozen-state renders. The saved B
  // controller is the result of continuous real input, never a synthetic pose.
  for(const variant of ['A','B']){
    await page.evaluate(variant=>{const g=window.spaceRunner;g.world.boundaries.field.material.uniforms.reactiveEnabled.value=variant==='B'?1:0;g.world.render(g.model,0);},variant);
    receipts.push({name,variant,...await snapshot(page,`${media}/${name}-${variant}.png`)});
    assert.equal(await page.evaluate(()=>window.boundaryState()),before,'Rendering wrote authoritative state');
  }
  const [a,b]=receipts.slice(-2);assert.equal(a.stateHash,b.stateHash);assert.equal(a.cameraHash,b.cameraHash);
  console.log('matched',name);
}
try{
 if(process.argv.includes('--control')){
  const baseline=JSON.parse(await readFile(`${directory}/baseline.json`,'utf8')),comparisons=[];
  const original=JSON.parse(await readFile(`${directory}/baseline-initial.json`,'utf8'));
  for(const [name,x,y,ticks]of scenarios.slice(0,6)){
    const {context,page,errors}=await open(browser,{variant:'A'});await advance(page,ticks/2,{x,y});
    const a=await snapshot(page,`${media}/control-${name}.png`),base=baseline.receipts.find(r=>r.name===name);
    assert.equal(a.stateHash,base.stateHash,`${name} model`);assert.equal(a.cameraHash,base.cameraHash,`${name} camera`);
    const initial=original.receipts.find(r=>r.name===name);
    assert.equal(a.pngHash,base.pngHash,`${name} baseline pixels`);assert.equal(a.pngHash,initial.pngHash,`${name} pre-implementation pixels`);assert.equal(a.cameraHash,initial.cameraHash);
    comparisons.push({name,baseline:base.pngHash,preImplementation:initial.pngHash,current:a.pngHash,stateHash:a.stateHash});
    allErrors.push(...errors);await context.close();
  }
  await writeFile(`${directory}/control.json`,JSON.stringify(comparisons,null,2));console.log('Six original A PNGs are byte-identical');
 }
 if(process.argv.includes('--stills')||process.argv.includes('--quick')){
  const sizes=process.argv.includes('--quick')?[[1280,720]]:viewports;
  for(const [width,height]of sizes)for(const [name,x,y,ticks]of scenarios){
    const {context,page,errors}=await open(browser,{viewport:{width,height},variant:'B'});
    await advance(page,ticks/2,{x,y});await pair(page,`${width}x${height}-${name}`);
    allErrors.push(...errors);await context.close();
  }
  if(!process.argv.includes('--quick'))for(const [width,height]of sizes){
    const {context,page,errors}=await open(browser,{viewport:{width,height},variant:'B',reduced:true});
    await advance(page,96,{x:1,y:1});await pair(page,`${width}x${height}-reduced-corner`);
    allErrors.push(...errors);await context.close();
  }
  if(!process.argv.includes('--quick'))for(const reduced of [false,true]){
    const {context,page,errors}=await open(browser,{viewport:{width:360,height:800},variant:'B',reduced});
    await advance(page,72,{x:1,y:0});await pair(page,`low-quality-${reduced?'reduced':'motion'}-right`);
    allErrors.push(...errors);await context.close();
  }
  await writeFile(`${directory}/stills${process.argv.includes('--quick')?'-quick':''}.json`,JSON.stringify({browser:browser.version(),receipts,errors:allErrors},null,2));
 }
 assert.deepEqual(allErrors,[]);
}finally{await browser.close();}
