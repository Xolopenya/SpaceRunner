import { CONFIG } from '../config.ts';
import { ARENA_SIDES, boundaryProximity } from './warp-corridor.ts';
import type { FragmentedWarpField } from './fragmented-warp.ts';
import type { BoundaryPresentation } from './arena-boundaries.ts';

/** DEV experiment only; imported by the DEV selector, never by simulation. */
export const REACTIVE = Object.freeze({ attack: .065, release: .16, contactGap: .025,
  rearmGap: .35, rippleSeconds: .65, cooldown: 1, mobileStrength: .78 });
export type BoundaryVariant = 'A' | 'B';

/** Fixed-size scalar state. The four channels are left, right, lower, upper. */
export class BoundaryResponse {
  readonly intensity = [0, 0, 0, 0];
  readonly contact = [0, 0, 0, 0];
  readonly age = [1, 1, 1, 1];
  private readonly armed = [true, true, true, true];
  reset(): void {
    this.intensity.fill(0);this.contact.fill(0);this.age.fill(REACTIVE.cooldown);this.armed.fill(true);
  }
  update(x: number, y: number, dt: number, state: string, reduced: boolean): void {
    if (state !== 'PLAYING' && state !== 'PAUSED') { this.reset();return; }
    if (reduced) this.contact.fill(0);
    if (state === 'PAUSED') return;
    const step = Math.min(.1, Math.max(0, Number.isFinite(dt) ? dt : 0));
    for (let i = 0; i < 4; i++) {
      const side = ARENA_SIDES[i]!, horizontal = Math.abs(side) === 1;
      const gap = (horizontal ? CONFIG.bounds.x : CONFIG.bounds.y) - Math.sign(side) * (horizontal ? x : y);
      const target = boundaryProximity(side, x, y), current = this.intensity[i]!;
      this.intensity[i] = current + (target - current) * -Math.expm1(-step / (target > current ? REACTIVE.attack : REACTIVE.release));
      this.age[i] = this.age[i]! + step;
      if (gap > REACTIVE.rearmGap) this.armed[i] = true;
      if (step > 0 && gap <= REACTIVE.contactGap && this.armed[i] && this.age[i]! >= REACTIVE.cooldown) {
        this.armed[i] = false;this.age[i] = 0;
      }
      this.contact[i] = reduced ? 0 : Math.max(0, 1 - this.age[i]! / REACTIVE.rippleSeconds) * .18;
    }
  }
}

/** Extend the existing ribbon shader once, before Launch. Uniform switches do
 * not compile programs, create geometry, write model state or use gameplay RNG. */
export class ReactiveBoundary implements BoundaryPresentation {
  readonly response = new BoundaryResponse();
  variant: BoundaryVariant = 'A';
  private readonly vertex: string;
  private readonly fragment: string;
  private disposed = false;
  private readonly field: FragmentedWarpField;
  constructor(field: FragmentedWarpField) {
    this.field=field;
    const m = field.material;
    this.vertex = m.vertexShader;this.fragment = m.fragmentShader;
    Object.assign(m.uniforms, {
      reactiveEnabled: {value: 0}, reactiveProximity: {value: this.response.intensity},
      reactiveContact: {value: this.response.contact}, reactiveAge: {value: this.response.age},
      reactiveShip: {value: [0, 0]}, reactiveScale: {value: 1},
    });
    m.vertexShader = this.vertex.replace('void main(){', `
uniform float reactiveEnabled;uniform vec4 reactiveProximity;uniform vec4 reactiveContact;uniform vec4 reactiveAge;
uniform vec2 reactiveShip;uniform float reactiveScale;varying float localGlow;
void main(){`).replace('gl_Position=projectionMatrix', `
 localGlow=0.0;
 if(reactiveEnabled>0.5){
  float strength=edge<0.5?reactiveProximity.x:edge<1.5?reactiveProximity.y:edge<2.5?reactiveProximity.z:reactiveProximity.w;
  float contact=edge<0.5?reactiveContact.x:edge<1.5?reactiveContact.y:edge<2.5?reactiveContact.z:reactiveContact.w;
  float age=edge<0.5?reactiveAge.x:edge<1.5?reactiveAge.y:edge<2.5?reactiveAge.z:reactiveAge.w;
  float lateral=edge<1.5?p.y-reactiveShip.y:p.x-reactiveShip.x;
  float span=edge<1.5?2.8:3.8;
  float local=exp(-pow(lateral/span,2.0))*(1.0-smoothstep(16.0,64.0,depth));
  float ripple=contact*exp(-pow((depth-(8.0+age*65.0))/7.0,2.0));
  localGlow=(strength*local+ripple)*reactiveScale;
  light+=fade*selected*localGlow*0.85;
  float width=category<0.5?0.12:category<1.5?0.10:0.07;
  // Stay inside the existing CPU station-exclusion padding (0.10m).
  float expand=(uv.y*2.0-1.0)*min(0.08,width*localGlow*0.85);
  if(category<0.5){p.z+=expand;depth-=expand;}else if(edge<1.5){p.y+=expand;}else{p.x+=expand;}
 }
 gl_Position=projectionMatrix`);
    m.fragmentShader = this.fragment.replace('void main(){', 'varying float localGlow;\nvoid main(){')
      .replace('if(alpha<0.001)discard;', 'if(localGlow>0.0)alpha+=light*endFade*halo*envelope*localGlow*0.45;if(alpha<0.001)discard;');
    m.needsUpdate = true;
  }
  select(variant: BoundaryVariant): void {
    this.variant = variant;this.reset();
    this.field.material.uniforms.reactiveEnabled!.value = variant === 'B' ? 1 : 0;
  }
  update(x: number, y: number, _distance: number, reduced: boolean, dt: number, state: string, mobile: boolean): void {
    if (this.variant === 'A' || this.disposed) return;
    this.response.update(x,y,dt,state,reduced);
    const u = this.field.material.uniforms, ship = u.reactiveShip!.value as number[];
    ship[0]=x;ship[1]=y;u.reactiveScale!.value = mobile ? REACTIVE.mobileStrength : 1;
  }
  reset(): void { this.response.reset(); }
  dispose(): void {
    if(this.disposed)return;this.disposed=true;
    const m=this.field.material;m.vertexShader=this.vertex;m.fragmentShader=this.fragment;
    for(const key of ['reactiveEnabled','reactiveProximity','reactiveContact','reactiveAge','reactiveShip','reactiveScale'])delete m.uniforms[key];
    m.needsUpdate=true;
  }
}
