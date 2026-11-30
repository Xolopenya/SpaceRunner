import { Group, Mesh, MeshStandardMaterial } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { AssetManager, normalizeModel } from '../assets/asset-manager.ts';
import { MODEL_ASSETS } from '../assets/catalog.ts';
import { ResourceOwner } from '../assets/resources.ts';
import type { ShipId } from './ships.ts';

const variants = {
  bastion: { filename: 'craft_speederD.glb', plates: 0x969b9a, accent: 0xbf8653, axialOffset: .14 },
  specter: { filename: 'craft_speederB.glb', plates: 0x788fb3, accent: 0x69d9df, axialOffset: 0 },
} as const;
type Variant = keyof typeof variants;

/** Preview and flight clone the same rigid templates. Alternate GLBs load on first inspection. */
export class FleetModels {
  private readonly templates = new Map<Variant, Group>();
  private readonly pending = new Map<Variant, Promise<void>>();
  private readonly resources = new ResourceOwner();
  private readonly loader = new GLTFLoader();
  private disposed = false;

  constructor(private readonly assets: AssetManager) {}

  ready(id: ShipId): boolean { return id === 'standard' || this.templates.has(id); }

  load(id: ShipId): Promise<void> {
    if (this.ready(id) || id === 'standard') return Promise.resolve();
    const existing = this.pending.get(id);
    if (existing) return existing;
    const spec = variants[id];
    const task = this.loader.loadAsync(`${import.meta.env.BASE_URL}assets/kenney-space/${spec.filename}`).then(({ scene }) => {
      if (this.disposed) {
        const orphan = new ResourceOwner();
        orphan.track(scene);
        orphan.dispose();
        return;
      }
      this.resources.track(scene);
      const model = normalizeModel(scene, MODEL_ASSETS[0]);
      model.position.z = spec.axialOffset;
      model.name = `asset:ship-${id}`;
      model.traverse(node => {
        if (!(node instanceof Mesh)) return;
        for (const material of Array.isArray(node.material) ? node.material : [node.material]) {
          if (!(material instanceof MeshStandardMaterial)) continue;
          if (material.name === 'metal') material.color.setHex(spec.plates);
          if (material.name === 'metalRed') material.color.setHex(spec.accent);
        }
      });
      this.templates.set(id, model);
    }).finally(() => this.pending.delete(id));
    this.pending.set(id, task);
    return task;
  }

  clone(id: ShipId): Group {
    if (id === 'standard') return this.assets.clone('ship');
    const template = this.templates.get(id);
    if (!template) throw new Error(`Ship model is unavailable: ${id}`);
    return template.clone(true);
  }

  dispose(): void {
    this.disposed = true;
    this.resources.dispose();
    this.templates.clear();
    this.pending.clear();
  }
}
