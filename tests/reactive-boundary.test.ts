import test from 'node:test';
import assert from 'node:assert/strict';
import { Scene } from 'three';
import { CONFIG } from '../src/config.ts';
import { ARENA_SIDES,boundaryProximity } from '../src/visuals/warp-corridor.ts';
import { BoundaryResponse,ReactiveBoundary,REACTIVE } from '../src/visuals/reactive-boundary.ts';
import { FragmentedWarpField } from '../src/visuals/fragmented-warp.ts';
import { ArenaBoundaries } from '../src/visuals/arena-boundaries.ts';
import { IntegratedModel } from '../src/integrated/model.ts';
import { certifiedInput } from './fixtures/fragment-flight.ts';

const settle=(r:BoundaryResponse,x:number,y:number,n=240,reduced=false)=>{for(let i=0;i<n;i++)r.update(x,y,1/120,'PLAYING',reduced);};
const view=()=>{const field=new FragmentedWarpField(),reaction=new ReactiveBoundary(field);reaction.select('B');return{field,reaction};};

test('proximity uses authoritative bounds, has a silent center and monotonic 2.4m approach',()=>{
  for(const side of ARENA_SIDES){
    const horizontal=Math.abs(side)===1,bound=horizontal?CONFIG.bounds.x:CONFIG.bounds.y;
    let last=0;
    for(let i=0;i<=100;i++){
      const position=Math.sign(side)*(bound-2.4+i*.024),value=boundaryProximity(side,horizontal?position:0,horizontal?0:position);
      assert.ok(value>=last-1e-12&&value<=1);last=value;
    }
    assert.equal(last,1);assert.equal(boundaryProximity(side,0,0),0);
  }
});
test('left and right channels remain independent',()=>{
  for(const sign of [-1,1]){const r=new BoundaryResponse();settle(r,sign*6,0);assert.ok(r.intensity[sign<0?0:1]!>.999);assert.equal(r.intensity[sign<0?1:0],0);assert.deepEqual(r.intensity.slice(2),[0,0]);}
});
test('upper and lower channels remain independent',()=>{
  for(const sign of [-1,1]){const r=new BoundaryResponse();settle(r,0,sign*3.6);assert.ok(r.intensity[sign<0?2:3]!>.999);assert.equal(r.intensity[sign<0?3:2],0);assert.deepEqual(r.intensity.slice(0,2),[0,0]);}
});
test('all four corners activate exactly their own two channels',()=>{
  for(const x of [-6,6])for(const y of [-3.6,3.6]){
    const r=new BoundaryResponse();settle(r,x,y);
    for(let i=0;i<4;i++)assert.ok(Math.abs(r.intensity[i]!-boundaryProximity(ARENA_SIDES[i]!,x,y))<1e-10);
  }
});
test('attack and release are continuous and frame-rate independent',()=>{
  const a=new BoundaryResponse(),b=new BoundaryResponse();
  for(let i=0;i<12;i++)a.update(-6,0,1/120,'PLAYING',false);
  for(let i=0;i<3;i++)b.update(-6,0,1/30,'PLAYING',false);
  assert.ok(Math.abs(a.intensity[0]!-b.intensity[0]!)<1e-12);
  assert.ok(a.intensity[0]!>.7&&a.intensity[0]!<.9);
  const before=a.intensity[0]!;a.update(0,0,1/120,'PLAYING',false);
  assert.ok(a.intensity[0]!<before&&a.intensity[0]!>before*.9);
  settle(a,0,0,480);assert.ok(a.intensity.every(x=>x<1e-10));
});
test('exact clamp gives a single bounded ripple, no repeating pulse while held',()=>{
  const r=new BoundaryResponse();r.update(6,0,1/120,'PLAYING',false);assert.equal(r.contact[1],.18);
  settle(r,6,0,1000);assert.equal(r.contact[1],0);assert.ok(r.intensity[1]!>.999);
  r.update(5.99,0,1/120,'PLAYING',false);assert.equal(r.contact[1],0);
  settle(r,5.5,0,120);r.update(6,0,1/120,'PLAYING',false);assert.equal(r.contact[1],.18);
});
test('rapid recontacts obey cooldown and invalid deltas remain finite',()=>{
  const r=new BoundaryResponse();r.update(6,0,1/120,'PLAYING',false);
  const age=r.age[1]!;r.update(0,0,1/120,'PLAYING',false);r.update(6,0,1/120,'PLAYING',false);
  assert.ok(r.age[1]!>age);
  for(const dt of [NaN,Infinity,-1,0,10])r.update(-6,3.6,dt,'PLAYING',false);
  assert.ok([...r.intensity,...r.contact,...r.age].every(Number.isFinite));
});
test('pause freezes intensity, contact and clock, resume continues the same transition',()=>{
  const r=new BoundaryResponse();r.update(-6,0,.016,'PLAYING',false);const before=JSON.stringify(r);
  for(let i=0;i<120;i++)r.update(6,3.6,.1,'PAUSED',false);
  assert.equal(JSON.stringify(r),before);r.update(-6,0,.016,'PLAYING',false);assert.ok(r.intensity[0]!>JSON.parse(before).intensity[0]);
});
test('game over, menu and restart clear all additional feedback',()=>{
  const {field,reaction}=view();
  for(const state of ['GAME_OVER','MENU','LOADING']){
    reaction.update(6,3.6,42,false,.1,'PLAYING',false);reaction.update(6,3.6,42,false,.1,state,false);
    assert.deepEqual(reaction.response.intensity,[0,0,0,0]);assert.deepEqual(reaction.response.contact,[0,0,0,0]);
  }
  reaction.update(-6,0,42,false,.1,'PLAYING',false);reaction.reset();
  assert.deepEqual(reaction.response.intensity,[0,0,0,0]);reaction.dispose();field.dispose();
});
test('reduced motion preserves steady width/light indication and removes transient ripple',()=>{
  const r=new BoundaryResponse();settle(r,6,-3.6,120,true);
  assert.ok(r.intensity[1]!>.999&&r.intensity[2]!>.999);assert.deepEqual(r.contact,[0,0,0,0]);
  r.reset();r.update(6,0,.016,'PLAYING',false);assert.ok(r.contact[1]!>0);
  r.update(6,0,0,'PAUSED',true);assert.deepEqual(r.contact,[0,0,0,0]);
});
test('mobile scales only visual gain; no new geometry, buffers, particles or program switches',()=>{
  const {field,reaction}=view(),g=field.geometry,m=field.material,p=g.getAttribute('position').array,shader=m.vertexShader,version=m.version;
  reaction.update(6,0,42,false,.016,'PLAYING',true);assert.equal(m.uniforms.reactiveScale!.value,REACTIVE.mobileStrength);
  const intensity=[...reaction.response.intensity];reaction.update(6,0,42,false,0,'PLAYING',false);
  assert.equal(m.uniforms.reactiveScale!.value,1);assert.deepEqual(reaction.response.intensity,intensity);
  for(let i=0;i<100;i++)reaction.select(i%2?'A':'B');
  assert.equal(m.version,version);assert.equal(m.vertexShader,shader);assert.equal(field.geometry,g);assert.equal(field.material,m);assert.equal(g.getAttribute('position').array,p);
  reaction.dispose();field.dispose();
});
test('default A leaves original math and uniforms unchanged and does not advance response',()=>{
  const f=new FragmentedWarpField(),originalVertex=f.material.vertexShader,originalFragment=f.material.fragmentShader;
  const r=new ReactiveBoundary(f);assert.equal(r.variant,'A');assert.equal(f.material.uniforms.reactiveEnabled!.value,0);
  for(let i=0;i<100;i++)r.update(-6,3.6,20,false,.1,'PLAYING',false);
  assert.deepEqual(r.response.intensity,[0,0,0,0]);assert.ok(f.material.vertexShader.includes('light=fade*selected*(0.30+0.65*approach);'));
  r.dispose();r.dispose();assert.equal(f.material.vertexShader,originalVertex);assert.equal(f.material.fragmentShader,originalFragment);assert.equal(f.material.uniforms.reactiveEnabled,undefined);f.dispose();
});
test('arena reset clears reaction while retaining selected B and original resource identities',()=>{
  const v=new ArenaBoundaries(new Scene()),r=new ReactiveBoundary(v.field);v.experiment=r;r.select('B');v.setMode('fragmented-warp');
  v.update(6,3.6,400,false,[],.1);v.reset();
  assert.equal(r.variant,'B');assert.deepEqual(r.response.intensity,[0,0,0,0]);assert.deepEqual(v.field.material.uniforms.proximity!.value,[0,0,0,0]);r.dispose();v.dispose();
});
test('matched integrated flight preserves complete simulation and deterministic obstacle/energy histories',()=>{
  const models=[new IntegratedModel(),new IntegratedModel()],views=models.map(()=>new ArenaBoundaries(new Scene()));
  const r=new ReactiveBoundary(views[1]!.field);views[1]!.experiment=r;r.select('B');
  for(const m of models){m.ready();m.start(42);}for(const v of views)v.setMode('fragmented-warp');
  const timing=new Set(['ms','maxMs','preparationMs','schedulerMs','maxChunkMs']);
  const state=(m:IntegratedModel)=>JSON.stringify(m,(key,value)=>timing.has(key)?undefined:value);
  for(let tick=0;tick<3600;tick++){
    const input=certifiedInput(models[0]!);
    models.forEach((m,i)=>{if(tick%2===0)m.beginPlanningFrame();m.step(CONFIG.step,input);if(tick%2===1)m.finishPlanningFrame(1/60);
      const before=state(m);views[i]!.update(m.ship.x,m.ship.y,m.distance,false,m.field.hazards,CONFIG.step,m.state,false);assert.equal(state(m),before);});
    if(tick%120===0)assert.equal(state(models[0]!),state(models[1]!));
  }
  assert.equal(state(models[0]!),state(models[1]!));assert.ok(models[0]!.distance>500);r.dispose();views.forEach(v=>v.dispose());
});
