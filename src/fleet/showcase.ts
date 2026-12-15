import { CylinderGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, TorusGeometry, Vector3 } from 'three';
import type { PerspectiveCamera, Scene } from 'three';
import { ResourceOwner } from '../assets/resources.ts';
import type { ShipId } from './ships.ts';

/** A display assembly in the flight scene. It uses the same camera, lights and draw pass. */
export class ShipShowcase {
  readonly root = new Group();
  readonly turntable = new Group();
  private readonly resources = new ResourceOwner();
  private readonly point = new Vector3();
  private readonly pedestal = new Group();
  private slot = { x: .66, y: .36, width: 0, height: 0 };
  private reveal = 1;
  private angle = -.88;
  shipId: ShipId = 'standard';
  hangar = false;

  constructor(scene: Scene, standard: Group) {
    this.root.name = 'hangar-showcase';
    const display = new Group();
    display.rotation.x = .29;
    const platform = new Mesh(new CylinderGeometry(1.56, 1.73, .24, 8),
      new MeshStandardMaterial({ color: 0x253343, metalness: .45, roughness: .62 }));
    platform.position.y = -.94;
    platform.rotation.y = Math.PI / 8;
    const edge = new Mesh(new TorusGeometry(1.46, .018, 5, 32), new MeshBasicMaterial({ color: 0x75ccd9 }));
    edge.rotation.x = -Math.PI / 2;
    edge.position.y = -.81;
    this.pedestal.add(platform, edge);
    display.add(this.pedestal);
    this.resources.track(display);
    display.add(this.turntable);
    this.root.add(display);
    this.setModel('standard', standard);
    this.root.visible = false;
    scene.add(this.root);
  }

  setModel(id: ShipId, model: Group): void {
    if (this.shipId !== id) this.reveal = .91;
    this.shipId = id;
    this.turntable.clear().add(model);
  }

  // Measure only when the menu layout changes, never during the render loop.
  fitPreview(slot: HTMLElement): void {
    if (!slot.offsetWidth || !slot.offsetHeight) return;
    this.slot = {
      x: (slot.offsetLeft + slot.offsetWidth / 2) / slot.parentElement!.clientWidth,
      y: (slot.offsetTop + slot.offsetHeight / 2) / slot.parentElement!.clientHeight,
      width: slot.offsetWidth, height: slot.offsetHeight,
    };
  }

  update(camera: PerspectiveCamera, width: number, height: number, dt: number, reduced: boolean): void {
    const portrait = width <= 600;
    const x = this.hangar ? (portrait ? .5 : .735) : this.slot.x;
    const y = this.hangar ? (portrait ? .195 : .455) : this.slot.y;
    const depth = portrait ? 12 : 9;
    const half = depth * Math.tan(camera.fov * Math.PI / 360);
    camera.updateMatrixWorld();
    this.root.position.copy(this.point.set((2 * x - 1) * half * camera.aspect, (1 - 2 * y) * half, -depth).applyMatrix4(camera.matrixWorld));
    this.root.quaternion.copy(camera.quaternion);
    this.pedestal.visible = this.hangar;
    const pixelsPerUnit = height / (2 * half);
    const fit = Math.min(this.slot.width / 4.2, this.slot.height / 2.6) / pixelsPerUnit;
    this.root.scale.setScalar(this.hangar || !fit ? Math.min(1, 960 / height) : fit);
    this.reveal = reduced ? 1 : Math.min(1, this.reveal + dt * .65);
    this.turntable.scale.setScalar(this.reveal);
    if (!reduced) this.angle = (this.angle + Math.min(.05, dt) * .37) % (Math.PI * 2);
    this.turntable.rotation.y = reduced ? -.88 : this.angle;
  }

  dispose(): void {
    this.root.removeFromParent();
    this.turntable.clear();
    this.resources.dispose();
  }
}
