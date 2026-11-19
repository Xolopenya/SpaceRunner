import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {startBrowser,directory} from './boundary-harness.mjs';

const browser=await startBrowser(),errors=[],receipts=[];
try{
 const context=await browser.newContext({viewport:{width:1440,height:1000}}),page=await context.newPage();
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 await page.goto(pathToFileURL(resolve('review-packages/FEEDBACK-001D-E/index.html')).href);
 const counts=await page.evaluate(async()=>{
   const images=[...document.images];for(const image of images)image.loading='eager';await Promise.all(images.map(image=>image.decode()));
   return{images:images.length,videos:document.querySelectorAll('video').length,broken:images.filter(image=>!image.naturalWidth).length};
 });assert.deepEqual(counts,{images:196,videos:8,broken:0});
 await page.waitForFunction(()=>[...document.querySelectorAll('video')].every(v=>v.readyState>=1&&Number.isFinite(v.duration)),null,{timeout:30000});
 const videos=await page.locator('video').evaluateAll(nodes=>nodes.map(v=>({file:v.getAttribute('src'),duration:v.duration,width:v.videoWidth,height:v.videoHeight,error:v.error?.message??null})));
 assert.ok(videos.every(v=>v.duration>2&&v.width>0&&!v.error));
 await page.evaluate(async()=>{
   for(const video of [...document.querySelectorAll('video')].slice(0,2))await new Promise(resolve=>{video.addEventListener('seeked',resolve,{once:true});video.currentTime=Math.min(5,video.duration/2);});
 });
 for(const width of [1440,390]){
   await page.setViewportSize({width,height:1000});
   const noOverflow=await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);assert.ok(noOverflow);
   await page.screenshot({path:`${directory}/gallery-${width}.png`});receipts.push({width,noOverflow,...counts});
 }
 assert.deepEqual(errors,[]);await context.close();
 await writeFile(`${directory}/gallery-verification.json`,JSON.stringify({browser:browser.version(),receipts,videos,errors,note:'Local extracted gallery; all 196 images decoded, eight native clips load metadata, two clips seek/decode, desktop/mobile overflow checked. Gallery preview timestamps are layout QA, not matched gameplay frames.'},null,2));
 console.log('Gallery PASS: 196 images, 8 videos, desktop/mobile layout');
}finally{await browser.close();}
