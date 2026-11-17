import { ReactiveBoundary } from '../visuals/reactive-boundary.ts';
import type { BoundaryVariant } from '../visuals/reactive-boundary.ts';
import type { World } from '../world.ts';

/** Opt-in development controls. No persistence or production entry point. */
export class BoundaryComparison {
  private readonly root = document.createElement('details');
  private readonly events = new AbortController();
  private readonly reaction: ReactiveBoundary;
  private readonly world: World;
  constructor(world: World, params: URLSearchParams) {
    this.world=world;
    this.reaction = new ReactiveBoundary(world.boundaries.field);
    world.boundaries.experiment = this.reaction;
    this.root.id='boundary-comparison';
    this.root.style.cssText='position:absolute;left:12px;bottom:58px;z-index:6;padding:4px;background:#07111eec;color:#b8dfe8;font:11px monospace;max-width:calc(100% - 24px)';
    const summary=document.createElement('summary');summary.style.cssText='padding:14px;cursor:pointer;min-height:44px';
    this.root.append(summary);
    const buttons:HTMLButtonElement[]=[];
    const select=(variant:BoundaryVariant)=>{
      this.reaction.select(variant);summary.textContent=`DEV · Boundary ${variant}`;
      for(const button of buttons)button.setAttribute('aria-pressed',String(button.dataset.boundary===variant));
    };
    for(const variant of ['A','B'] as const){
      const button=document.createElement('button');button.dataset.boundary=variant;
      button.textContent=variant==='A'?'A · Combined C':'B · Reactive';
      button.style.cssText='padding:8px;margin:3px;border:1px solid #4b7d8c;background:#142b3a;color:#d2eef4;min-height:44px';
      button.addEventListener('click',()=>select(variant),{signal:this.events.signal});buttons.push(button);this.root.append(button);
    }
    select(params.get('boundary')==='B'?'B':'A');
    document.getElementById('game')!.append(this.root);
  }
  dispose():void{
    this.events.abort();this.root.remove();
    this.world.boundaries.experiment=undefined;this.reaction.dispose();
  }
}
