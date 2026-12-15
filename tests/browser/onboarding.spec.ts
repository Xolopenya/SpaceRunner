import {test,expect,type Page} from '@playwright/test';
import {observeOrdinaryLaunch,declineStatistics} from './helpers';
import {mkdir,writeFile} from 'node:fs/promises';
const dir='.cache/review/UX-001';

async function boot(page:Page,query='?seed=42',touch=false){
 await declineStatistics(page);
 await page.addInitScript(()=>{window.requestAnimationFrame=()=>0;window.cancelAnimationFrame=()=>{};});
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});page.on('requestfailed',r=>errors.push(r.failure()?.errorText??'request failed'));
 await page.goto('/'+query);await expect(page.locator('#menu')).toBeVisible();
 await observeOrdinaryLaunch(page,'onboardingQA');
 if(touch)await page.locator('#launch').tap();else await page.locator('#launch').click();
 await page.waitForFunction(()=>!!(window as any).onboardingQA,null,{polling:50});
 await page.waitForFunction(()=>(window as any).onboardingQA.audio.status==='running',null,{polling:50});
 await page.evaluate(async()=>{await (window as any).onboardingQA.audio.graph.samples.ready;});
 return errors;
}
async function ticks(page:Page,count=2,target?:number){
 return page.evaluate(({count,target})=>{
  const g=(window as any).onboardingQA,draw=g.world.renderer.render;g.world.renderer.render=()=>{};
  try{for(let i=0;i<(target===undefined?count:5000);i+=2){
   if(target!==undefined&&g.model.distance>=target)break;
   g.loop.update(1/120);g.loop.update(1/120);g.loop.render(1/60);
   if(target!==undefined&&g.model.state!=='PLAYING')throw Error('Unexpected end of flight');
  }}finally{g.world.renderer.render=draw;g.loop.render(0);}
  return{distance:g.model.distance,hull:g.model.hull,energy:g.model.fragments.count,x:g.model.ship.x,fault:g.model.field.fault,opening:g.model.onboarding.enabled};
 },{count,target});
}
async function shot(page:Page,name:string){
 await mkdir(dir+'/evidence',{recursive:true});await page.screenshot({path:`${dir}/evidence/${name}.png`});
}
async function fits(page:Page){
 expect(await page.locator('#onboarding').evaluate(n=>{const r=n.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&n.scrollWidth<=n.clientWidth;})).toBe(true);
}
async function resize(page:Page,width:number,height:number){
 await page.setViewportSize({width,height});
 await page.waitForFunction(()=>{const g=(window as any).onboardingQA,r=document.getElementById('flight')!.getBoundingClientRect();return Math.abs(g.world.flightCamera.camera.aspect-r.width/r.height)<1e-6;},null,{polling:50});
 await ticks(page,0); // Held RAF fixtures must draw again after buffer resize.
}

test('first normal run teaches a real dodge and three pickups; replay/reload skip and query replays',async({page})=>{
 const errors=await boot(page);await page.keyboard.down('d');await ticks(page,32);await page.keyboard.up('d');
 const dodge=await ticks(page,0,75);expect(dodge.x).toBeGreaterThan(2);expect(dodge.x).toBeLessThan(2.8);
 await expect(page.locator('#onboarding')).toHaveAttribute('data-step','dodge');
 await expect(page.locator('.lesson-dodge strong')).toHaveCSS('opacity','1');
 await expect(page.locator('.lesson-dodge .desktop-control')).toBeVisible();await fits(page);await shot(page,'desktop-obstacles');
 const collect=await ticks(page,0,145);expect(collect.hull).toBe(3);expect(collect.fault).toBeUndefined();
 await expect(page.locator('#onboarding')).toHaveAttribute('data-step','collect');await expect(page.locator('.lesson-collect strong')).toHaveCSS('opacity','1');await shot(page,'desktop-shards');
 await ticks(page,0,168);await expect(page.locator('#energy-count')).toHaveText('01');await expect(page.locator('#energy-plus')).toHaveText('+1');await expect(page.locator('#energy-block')).toHaveAttribute('data-pulse','true');await shot(page,'desktop-energy');
 const normal=await ticks(page,0,250);expect(normal.hull).toBe(3);expect(normal.energy).toBe(3);expect(normal.fault).toBeUndefined();await expect(page.locator('#onboarding')).toBeHidden();
 expect(await page.evaluate(()=>{const g=(window as any).onboardingQA;return g.model.field.events.some((e:any)=>e.ids.some((id:string)=>!id.startsWith('onboarding-v1')));})).toBe(true);
 await page.locator('#pause').click();await page.locator('#restart-pause').click();expect((await ticks(page)).opening).toBe(false);await expect(page.locator('#energy-count')).toHaveText('00');await expect(page.locator('#energy-block')).toHaveAttribute('data-pulse','false');
 await page.reload();await expect(page.locator('#menu')).toBeVisible();await observeOrdinaryLaunch(page,'onboardingQA');await page.locator('#launch').click();expect((await ticks(page)).opening).toBe(false);
 await page.goto('/?seed=42&tutorial=1');await expect(page.locator('#menu')).toBeVisible();await observeOrdinaryLaunch(page,'onboardingQA');await page.locator('#launch').click();expect((await ticks(page)).opening).toBe(true);
 await page.evaluate(async()=>{await (window as any).onboardingQA.audio.graph?.samples.ready;});expect(errors).toEqual([]);
 await writeFile(dir+'/desktop-smoke.json',JSON.stringify({method:'Ordinary URL, genuine D key and original fixed Game loop. No hazard/HP/ship/score injection; draws suppressed only during accelerated waits, restored for screenshots.',dodge,collect,normal,errors},null,2));
});

test('Audio owns Escape/P; neither native nor retargeted keys or Resume can play behind dialog',async({page})=>{
 const errors=await boot(page,'?seed=42&tutorial=0');await page.locator('#pause').click();await page.getByRole('button',{name:'Sound settings',exact:true}).click();
 await page.keyboard.press('p');await expect(page.locator('#sound-settings')).toBeVisible();await expect(page.locator('#game')).toHaveAttribute('data-state','PAUSED');
 await page.keyboard.down('w');await page.evaluate(()=>{(window as any).onboardingQA.resume();});const held=await ticks(page,120);await page.keyboard.up('w');expect(held.distance).toBe(0);expect(held.x).toBe(0);
 await shot(page,'paused-settings');await page.keyboard.press('Escape');await expect(page.locator('#sound-settings')).not.toBeVisible();await expect(page.locator('#game')).toHaveAttribute('data-state','PAUSED');
 await page.getByRole('button',{name:'Sound settings',exact:true}).click();
 await page.evaluate(()=>window.dispatchEvent(new KeyboardEvent('keydown',{code:'Escape',bubbles:true})));
 await expect(page.locator('#sound-settings')).not.toBeVisible();await expect(page.locator('#game')).toHaveAttribute('data-state','PAUSED');
 await page.locator('#resume').click();const resumed=await ticks(page);expect(resumed.distance).toBeGreaterThan(0);expect(resumed.x).toBe(0);expect(errors).toEqual([]);
});

test.describe('touch and reduced motion',()=>{
 test.use({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
 test('real drag clears the row, portrait/landscape instructions fit, and energy is visible',async({page})=>{
  const errors=await boot(page,'?seed=42',true),cdp=await page.context().newCDPSession(page);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:170,y:520}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:250,y:520}]});await ticks(page,32);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await ticks(page,0,75);await expect(page.locator('.lesson-dodge .touch-control')).toBeVisible();await expect(page.locator('.lesson-dodge .desktop-control')).toBeHidden();await expect(page.locator('.lesson-dodge strong')).toHaveCSS('animation-name','none');await fits(page);await shot(page,'portrait-obstacles');
  const collect=await ticks(page,0,145);expect(collect.hull).toBe(3);await resize(page,932,430);await fits(page);await shot(page,'landscape-shards');
  const pickup=await ticks(page,0,168);expect(pickup.energy).toBe(1);await resize(page,390,844);await expect(page.locator('#energy-count')).toHaveText('01');await expect(page.locator('#energy-count')).toHaveCSS('transform','none');await shot(page,'portrait-energy');
  await ticks(page,0,250);await expect(page.locator('#onboarding')).toBeHidden();expect(errors).toEqual([]);
 });
});
