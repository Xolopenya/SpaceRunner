import assert from 'node:assert/strict';
import { readFile,writeFile,copyFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import {startBrowser,open,advance,snapshot,directory,media,hash} from './boundary-harness.mjs';
if(!process.env.PLAYWRIGHT_BROWSERS_PATH&&existsSync('.cache/playwright/ffmpeg-1013/ffmpeg-win64.exe'))process.env.PLAYWRIGHT_BROWSERS_PATH=resolve('.cache/playwright');
const browser=await startBrowser(),errors=[];
const stats=a=>{const b=[...a].sort((a,b)=>a-b),q=p=>b[Math.floor((b.length-1)*p)];return{n:b.length,mean:a.reduce((x,y)=>x+y,0)/a.length,p50:q(.5),p95:q(.95),p99:q(.99),max:b.at(-1)};};
const sequence=[['center',30,0,0],['right approach',90,1,0],['right hold',30,1,0],['retreat',60,-1,0],['left approach',60,-1,0],['left along boundary',72,-1,1],['upper traverse',120,1,1],['right downward',100,1,-1],['lower traverse',120,-1,-1],['rapid diagonal reversal',90,1,1]];
async function pair(page,name,receipts){
  for(const variant of ['A','B']){
    await page.evaluate(variant=>{const g=window.spaceRunner;g.world.boundaries.field.material.uniforms.reactiveEnabled.value=variant==='B'?1:0;g.world.render(g.model,0);},variant);
    receipts.push({name,variant,...await snapshot(page,`${media}/${name}-${variant}.png`)});
  }
  const [a,b]=receipts.slice(-2);assert.equal(a.stateHash,b.stateHash);assert.equal(a.cameraHash,b.cameraHash);
}
try{
 if(process.argv.includes('--contexts')){
  const receipts=[];
  for(const [width,height]of [[1280,720],[390,844],[932,430]]){
    const s=await open(browser,{variant:'B',viewport:{width,height}});
    await advance(s.page,240,{x:1,y:0});
    const hazards=await s.page.evaluate(()=>window.spaceRunner.model.field.hazards.filter(h=>h.active&&h.z<0&&h.z>-65).map(h=>({x:h.x,y:h.y,z:h.z,kind:h.kind})));
    assert.ok(hazards.length);await pair(s.page,`${width}x${height}-near-obstacles`,receipts);
    receipts.at(-1).hazards=hazards;errors.push(...s.errors);await s.context.close();
  }
  for(const [width,height]of [[1280,720],[390,844],[932,430]]){
    let captured=false;
    for(const seed of [42,0,3]){
      const s=await open(browser,{variant:'B',seed,viewport:{width,height}});
      const result=await s.page.evaluate(()=>{
        const g=window.spaceRunner,m=g.model,draw=g.world.renderer.render;g.world.renderer.render=()=>{};
        const pilot=()=>{const w=m.field.certificate;let t=w?Math.round((m.elapsed-w.context.elapsed)*120):0;for(const c of w?.controls??[]){if(t<c.ticks)return c.input;t-=c.ticks;}return{x:0,y:0};};
        let found;
        for(let i=0;i<8000&&m.state==='PLAYING';i++){
          window.boundaryStep(pilot);
          const p=m.fragments.active.find(p=>p.passDistance-m.distance>55&&p.passDistance-m.distance<85);
          if(p){found={...p};break;}
        }
        if(found){
          const sideX=6-Math.abs(found.x),sideY=3.6-Math.abs(found.y),horizontal=sideX<sideY;
          const tx=horizontal?(found.x<0?-6:6):found.x,ty=horizontal?found.y:(found.y<0?-3.6:3.6);
          for(let i=0;i<90&&m.state==='PLAYING';i++)window.boundaryStep({x:Math.max(-1,Math.min(1,(tx-m.ship.x)*3-m.ship.vx*.5)),y:Math.max(-1,Math.min(1,(ty-m.ship.y)*3-m.ship.vy*.5))});
        }
        g.world.renderer.render=draw;g.world.render(m,0);
        return{found,state:m.state,distance:m.distance,ship:{...m.ship},proximity:[...g.world.boundaries.field.material.uniforms.proximity.value],active:m.fragments.active};
      });
      if(result.found&&result.state==='PLAYING'&&result.proximity.some(x=>x>.2)&&result.active.some(p=>p.id===result.found.id)){
        await pair(s.page,`${width}x${height}-near-energy`,receipts);receipts.at(-1).context={seed,...result};captured=true;
      }
      errors.push(...s.errors);await s.context.close();if(captured)break;
    }
    assert.ok(captured,`No genuine boundary/shard context at ${width}`);
  }
  // Temporal cases share one continuous ordinary steering history.
  const s=await open(browser,{variant:'B'});
  for(const [name,count,x,y]of sequence){await advance(s.page,count,{x,y});await pair(s.page,`sequence-${name.replaceAll(' ','-')}`,receipts);}
  errors.push(...s.errors);await s.context.close();
  await writeFile(`${directory}/contexts.json`,JSON.stringify({browser:browser.version(),receipts,sequence,errors},null,2));
  console.log('Context pairs',receipts.length/2);
 }
 if(process.argv.includes('--videos')){
  const rows=[];
  for(const [width,height]of [[1280,720],[390,844],[932,430]])for(const variant of ['A','B']){
    const s=await open(browser,{variant,video:true,viewport:{width,height}}),timeline=[];
    for(const [name,count,x,y]of sequence){await advance(s.page,count,{x,y},true);timeline.push({name,frames:count,stateHash:hash(await s.page.evaluate(()=>window.boundaryState()))});}
    const state=await s.page.evaluate(()=>({state:window.spaceRunner.model.state,hull:window.spaceRunner.model.hull,distance:window.spaceRunner.model.distance})),video=s.page.video();
    errors.push(...s.errors);await s.context.close();const file=`approach-retreat-${width}x${height}-${variant}.webm`;await copyFile(await video.path(),`${media}/${file}`);
    rows.push({variant,width,height,file,timeline,state});console.log('Video',file);
  }
  for(let i=0;i<rows.length;i+=2)assert.deepEqual(rows[i].timeline,rows[i+1].timeline);
  await writeFile(`${directory}/videos.json`,JSON.stringify({browser:browser.version(),rows,sequence,errors,note:'Actual headless Chrome recorder; silent. Ordinary input via InputManager; 2 fixed simulation steps per native RAF. A/B use identical seed, schedule and Hybrid camera. No fabricated objects or poses. Wall-clock video duration depends on native browser capture cadence.'},null,2));
 }
 if(process.argv.includes('--performance')){
  const rows=[];
  // Sequential, with no simultaneous tests, recording or screenshot work.
  for(const [width,height]of [[1280,720],[390,844]])for(const variant of ['A','B']){
    const s=await open(browser,{variant,viewport:{width,height}}),cdp=await s.context.newCDPSession(s.page);
    await cdp.send('HeapProfiler.collectGarbage');
    const row=await s.page.evaluate(async({variant,width,height})=>{
      const g=window.spaceRunner,m=g.model,w=g.world,raf=[],callback=[],fieldCost=[],calls=[],segments=[],particles=[];
      const pilot=()=>{const c=m.field.certificate;let t=c?Math.round((m.elapsed-c.context.elapsed)*120):0;for(const r of c?.controls??[]){if(t<r.ticks)return r.input;t-=r.ticks;}return{x:0,y:0};};
      const countParticles=()=>{let count=0;w.scene.traverseVisible(n=>{if(n.isPoints&&!n.name.startsWith('stars')){let root=n;while(root.parent&&root.parent!==w.scene)root=root.parent;if(['impact-vfx','collision-vfx','ship-destruction'].includes(root.name))count+=Math.min(n.geometry.drawRange.count,n.geometry.attributes.position.count);}});return count;};
      // Warm all current field programs before the measured interval.
      for(let i=0;i<60;i++)window.boundaryStep(pilot);
      const programsBefore=w.renderer.info.programs.length,heapBefore=performance.memory?.usedJSHeapSize??null;
      const update=w.boundaries.update.bind(w.boundaries);let cost=0;
      w.boundaries.update=(...args)=>{const at=performance.now();update(...args);cost+=performance.now()-at;};
      let previous;
      await new Promise(resolve=>{const frame=()=>{
        const now=performance.now();if(previous!==undefined)raf.push(now-previous);previous=now;
        cost=0;const at=performance.now();window.boundaryStep(pilot);callback.push(performance.now()-at);fieldCost.push(cost);
        calls.push(w.renderer.info.render.calls);segments.push(w.boundaries.field.activeSegments);particles.push(countParticles());
        if(callback.length<1200)window.nativeRAF(frame);else resolve();};window.nativeRAF(frame);});
      w.boundaries.update=update;
      const gl=w.renderer.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info');
      return{variant,width,height,raf,callback,fieldCost,calls,segments,particles,programsBefore,programsAfter:w.renderer.info.programs.length,memory:{...w.renderer.info.memory},heapBefore,
        renderer:debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),model:window.boundaryState(),outcome:{state:m.state,hull:m.hull,distance:m.distance}};
    },{variant,width,height});
    await cdp.send('HeapProfiler.collectGarbage');row.heapAfter=await s.page.evaluate(()=>performance.memory?.usedJSHeapSize??null);
    row.stateHash=hash(row.model);delete row.model;
    row.fps=1000/(row.raf.reduce((a,b)=>a+b,0)/row.raf.length);
    row.frameTime=stats(row.raf);row.boundaryMs=stats(row.fieldCost);row.callbackMs=stats(row.callback);row.drawCalls=stats(row.calls);row.activeSegments=stats(row.segments);row.activeVfxParticles=stats(row.particles);row.boundaryParticles=0;
    const restarts=[];
    for(let i=0;i<20;i++){
      await s.page.locator('#pause').click();await s.page.locator('#restart-pause').click();await advance(s.page,72,{x:1,y:0});
      restarts.push(await s.page.evaluate(()=>{const g=window.spaceRunner,w=g.world;return{distance:g.model.distance,hull:g.model.hull,memory:{...w.renderer.info.memory},programs:w.renderer.info.programs.length,intensity:[...w.boundaries.experiment.response.intensity]};}));
      if(i===0){
        row.edge=await s.page.evaluate(()=>new Promise(resolve=>{
          const g=window.spaceRunner,w=g.world,raf=[],callback=[],calls=[];let previous,count=0;
          const frame=()=>{const now=performance.now();if(previous!==undefined)raf.push(now-previous);previous=now;const at=performance.now();window.boundaryStep({x:1,y:0});callback.push(performance.now()-at);calls.push(w.renderer.info.render.calls);
            if(++count<180)window.nativeRAF(frame);else resolve({raf,callback,calls,model:window.boundaryState(),intensity:[...w.boundaries.experiment.response.intensity]});};window.nativeRAF(frame);
        }));
        row.edge.stateHash=hash(row.edge.model);delete row.edge.model;row.edge.frameTime=stats(row.edge.raf);row.edge.callbackMs=stats(row.edge.callback);row.edge.drawCalls=stats(row.edge.calls);row.edge.fps=1000/row.edge.frameTime.mean;
      }
    }
    assert.ok(restarts.every(r=>r.hull===3&&JSON.stringify(r.memory)===JSON.stringify(restarts[0].memory)&&r.programs===restarts[0].programs));row.restarts=restarts;
    await cdp.send('HeapProfiler.collectGarbage');row.heapAfterRestarts=await s.page.evaluate(()=>performance.memory?.usedJSHeapSize??null);
    row.cleanup=await s.page.evaluate(()=>{const w=window.spaceRunner.world;window.spaceRunner.dispose();return{memory:{...w.renderer.info.memory},programs:w.renderer.info.programs.length};});
    assert.equal(row.cleanup.memory.geometries,0);
    errors.push(...s.errors);await s.context.close();rows.push(row);
    await writeFile(`${directory}/performance-progress.json`,JSON.stringify({browser:browser.version(),rows,errors},null,2));console.log('Measured',width,variant,row.fps,row.frameTime.p95);
  }
  for(let i=0;i<rows.length;i+=2){assert.equal(rows[i].stateHash,rows[i+1].stateHash);assert.equal(rows[i].edge.stateHash,rows[i+1].edge.stateHash);assert.deepEqual(rows[i].drawCalls,rows[i+1].drawCalls);assert.equal(rows[i].programsAfter,rows[i+1].programsAfter);assert.deepEqual(rows[i].cleanup,rows[i+1].cleanup);}
  await writeFile(`${directory}/performance.json`,JSON.stringify({browser:browser.version(),rows,errors,note:'Sequential 1200 native RAF frames per case after 60-frame warmup. Identical seed42/certificate-controlled ordinary inputs and camera. Profiling scene, not a human playtest. Mobile is viewport/touch emulation on the same desktop GPU. CPU callback and RAF intervals are not GPU timer measurements; JS heap includes all game systems. Twenty real UI restarts per case drive toward the right boundary.'},null,2));
 }
 if(process.argv.includes('--energy-videos')){
  const contexts=JSON.parse(await readFile(`${directory}/contexts.json`,'utf8'));
  const seed=contexts.receipts.find(r=>r.name==='1280x720-near-energy'&&r.variant==='B').context.seed;
  const videos=JSON.parse(await readFile(`${directory}/videos.json`,'utf8')),added=[];
  for(const variant of ['A','B']){
    const s=await open(browser,{variant,seed,video:true});
    const goal=await s.page.evaluate(()=>{
      const g=window.spaceRunner,m=g.model,draw=g.world.renderer.render;g.world.renderer.render=()=>{};
      const pilot=()=>{const w=m.field.certificate;let t=w?Math.round((m.elapsed-w.context.elapsed)*120):0;for(const c of w?.controls??[]){if(t<c.ticks)return c.input;t-=c.ticks;}return{x:0,y:0};};
      let found;for(let i=0;i<8000&&m.state==='PLAYING';i++){window.boundaryStep(pilot);const p=m.fragments.active.find(p=>p.passDistance-m.distance>55&&p.passDistance-m.distance<85);if(p){found={...p};break;}}
      g.world.renderer.render=draw;g.world.render(m,0);if(!found)throw Error('Missing real shard');
      const horizontal=6-Math.abs(found.x)<3.6-Math.abs(found.y);
      return{found,horizontal,x:horizontal?(found.x<0?-6:6):found.x,y:horizontal?found.y:(found.y<0?-3.6:3.6)};
    });
    await s.page.evaluate(goal=>new Promise(resolve=>{
      const m=window.spaceRunner.model;let n=0;
      const frame=()=>{window.boundaryStep({x:Math.max(-1,Math.min(1,(goal.x-m.ship.x)*3-m.ship.vx*.5)),y:Math.max(-1,Math.min(1,(goal.y-m.ship.y)*3-m.ship.vy*.5))});if(++n<90)window.nativeRAF(frame);else resolve();};window.nativeRAF(frame);
    }),goal);
    const timeline=[{name:'near actual energy',stateHash:hash(await s.page.evaluate(()=>window.boundaryState()))}];
    await advance(s.page,60,goal.horizontal?{x:-Math.sign(goal.x),y:0}:{x:0,y:-Math.sign(goal.y)},true);
    timeline.push({name:'retreat',stateHash:hash(await s.page.evaluate(()=>window.boundaryState()))});
    const state=await s.page.evaluate(()=>({state:window.spaceRunner.model.state,hull:window.spaceRunner.model.hull,distance:window.spaceRunner.model.distance})),video=s.page.video();
    errors.push(...s.errors);await s.context.close();const file=`near-energy-1280x720-${variant}.webm`;await copyFile(await video.path(),`${media}/${file}`);
    added.push({variant,width:1280,height:720,scenario:'Boundary near a real energy trail (accelerated prefix)',seed,goal,timeline,state,file});
  }
  assert.deepEqual(added[0].timeline,added[1].timeline);videos.rows.push(...added);videos.errors.push(...errors);
  videos.note+=' The two near-energy clips accelerate the certified prefix, then record 90 native approach frames and 60 retreat frames beside an actual generated shard.';
  await writeFile(`${directory}/videos.json`,JSON.stringify(videos,null,2));console.log('Added matched near-energy videos');
 }
 if(process.argv.includes('--long')){
  const rows=[];
  for(const variant of ['A','B']){
    const s=await open(browser,{variant}),row=await s.page.evaluate(()=>new Promise(resolve=>{
      const g=window.spaceRunner,m=g.model,w=g.world,raf=[],resources=[];let previous;
      const pilot=()=>{const c=m.field.certificate;let t=c?Math.round((m.elapsed-c.context.elapsed)*120):0;for(const r of c?.controls??[]){if(t<r.ticks)return r.input;t-=r.ticks;}return{x:0,y:0};};
      let frameCount=0;
      const frame=()=>{
        const now=performance.now();if(previous!==undefined)raf.push(now-previous);previous=now;
        window.boundaryStep(pilot);frameCount++;
        if(frameCount%600===0)resources.push({frame:frameCount,distance:m.distance,hull:m.hull,state:m.state,memory:{...w.renderer.info.memory},programs:w.renderer.info.programs.length});
        if(frameCount<7200)window.nativeRAF(frame);else resolve({raf,resources,model:window.boundaryState(),state:m.state,distance:m.distance,hull:m.hull});
      };window.nativeRAF(frame);
    }));
    row.variant=variant;row.stateHash=hash(row.model);delete row.model;row.frameTime=stats(row.raf);row.fps=1000/row.frameTime.mean;
    assert.equal(row.state,'PLAYING');assert.ok(row.distance>2500);errors.push(...s.errors);await s.context.close();rows.push(row);
    await writeFile(`${directory}/long-progress.json`,JSON.stringify({browser:browser.version(),rows,errors},null,2));console.log('Extended flight',variant,row.distance,row.hull,row.fps);
  }
  assert.equal(rows[0].stateHash,rows[1].stateHash);
  await writeFile(`${directory}/long.json`,JSON.stringify({browser:browser.version(),rows,errors,note:'Two sequential continuous 7200-frame certificate-piloted flights, 120 simulated seconds each, ordinary fixed-step updates/events/UI/render. No human comprehension or physical phone claim.'},null,2));
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close();}
