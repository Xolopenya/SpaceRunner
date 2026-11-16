import {test} from 'node:test';
import assert from 'node:assert/strict';
import {IntegratedModel} from '../src/integrated/model.ts';
import {ONBOARDING,OnboardingProgress,openingStage,openingTransaction,withOpening} from '../src/onboarding.ts';
import {INTEGRATED_GEOMETRY} from '../src/integrated/model.ts';
import {certifiedInput} from './fixtures/fragment-flight.ts';

test('onboarding is attempted once; reload, query replay/skip and denied storage are explicit',()=>{
 let saved:string|null=null;const storage=()=>({getItem:()=>saved,setItem(_k:string,v:string){saved=v;}});
 const first=new OnboardingProgress(storage);assert.equal(first.take(),true);assert.equal(first.take(),false);
 assert.equal(new OnboardingProgress(storage).take(),false);
 const replay=new OnboardingProgress(storage,'?tutorial=1');assert.equal(replay.take(),true);assert.equal(replay.take(),false);
 assert.equal(new OnboardingProgress(storage,'?tutorial=0').take(),false);
 assert.equal(new OnboardingProgress(storage,'?debug=integrated').take(),false);
 assert.equal(new OnboardingProgress(storage,'?debug=integrated&tutorial=1').take(),true);
 const denied=new OnboardingProgress(()=>{throw Error('denied');});assert.equal(denied.take(),true);assert.equal(denied.take(),false);
});

test('real opening admits mixed GLBs, a wide steerable gap and three ordinary pickups; normal field follows',()=>{
 const m=new IntegratedModel();m.onboarding.enabled=true;m.ready();m.start(42);
 const pickups:number[]=[];m.events.subscribe(e=>{if(e.type==='collectible.collected')pickups.push(e.payload.total);});
 let seen=false;
 for(let tick=0;m.distance<700&&m.state==='PLAYING'&&tick<6000;tick++){
  if(tick%2===0)m.beginPlanningFrame();
  const input=m.distance<235?{x:Math.max(-1,Math.min(1,(2.4-m.ship.x)*2.6-m.ship.vx*.8)),y:0}:certifiedInput(m);
  m.step(1/120,input);m.events.flush();if(tick%2===1)m.finishPlanningFrame(1/60);
  if(m.distance<ONBOARDING.collectFrom)assert.equal(m.fragments.active.length,0);
  if(m.field.lastOutcome?.transaction?.provenance.version===ONBOARDING.version)seen=true;
  assert.equal(m.field.fault,undefined);
 }
 assert.equal(seen,true);assert.equal(m.hull,3);assert.deepEqual(pickups.slice(0,3),[1,2,3]);assert.ok(m.distance>=700);
 assert.equal(openingStage(m),undefined);assert.equal(m.phase,2);
 assert.ok(m.field.events.some(e=>e.ids.some(id=>!id.startsWith(ONBOARDING.version))));m.dispose();
});

test('missing the opening dodge uses actual damage, costs only one HP, and never auto-collects',()=>{
 const m=new IntegratedModel();m.onboarding.enabled=true;m.ready();m.start(0);
 for(let t=0;m.distance<235&&t<2000;t++){if(t%2===0)m.beginPlanningFrame();m.step(1/120,{x:0,y:0});if(t%2===1)m.finishPlanningFrame(1/60);m.events.flush();}
 assert.equal(m.hull,2);assert.equal(m.hitSerial,1);assert.equal(m.fragments.count,0);assert.equal(m.field.fault,undefined);m.dispose();
});

test('fixed payload rejects edits; disabled onboarding keeps the approved neutral flight',()=>{
 const m=new IntegratedModel(),base=m.field.experiment!,wrapped=withOpening(base,INTEGRATED_GEOMETRY);
 wrapped.enabled=true;
 const tx=openingTransaction(42),section={seed:42,encounter:ONBOARDING.version} as Parameters<typeof wrapped.candidate>[0];
 const geometry=wrapped.candidate(section).geometry;
 assert.equal(geometry.inspect(tx,[]).status,'valid');
 assert.equal(geometry.inspect({...tx,hazards:tx.hazards.slice(1)},[]).status,'invalid');
 assert.equal(geometry.validHazard({...tx.hazards[0]!,radius:2}),false);
 m.ready();m.start(42);
 for(let t=0;t<12000&&m.state==='PLAYING';t++){if(t%2===0)m.beginPlanningFrame();m.step(1/120,{x:0,y:0});if(t%2===1)m.finishPlanningFrame(1/60);m.events.flush();}
 assert.equal(m.score,868);assert.equal(m.hull,0);assert.equal(m.fragments.count,0);assert.equal(m.field.fault,undefined);m.dispose();
});
