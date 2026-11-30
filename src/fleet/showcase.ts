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
  private angle = -.55;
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
    display.add(platform, edge);
    this.resources.track(display);
    display.add(this.turntable);
    this.root.add(display);
    this.setModel('standard', standard);
    this.root.visible = false;
    scene.add(this.root);
  }

  setModel(id: ShipId, model: Group): void {
    this.shipId = id;
    this.turntable.clear().add(model);
  }

  update(camera: PerspectiveCamera, width: number, height: number, dt: number, reduced: boolean): void {
    const portrait = width <= 600;
    const x = portrait ? .5 : .735;
    const y = portrait ? (this.hangar ? .225 : .415) : (this.hangar ? .455 : .395);
    const depth = portrait ? 12 : 9;
    const half = depth * Math.tan(camera.fov * Math.PI / 360);
    camera.updateMatrixWorld();
    this.root.position.copy(this.point.set((2 * x - 1) * half * camera.aspect, (1 - 2 * y) * half, -depth).applyMatrix4(camera.matrixWorld));
    this.root.quaternion.copy(camera.quaternion);
    this.root.scale.setScalar(Math.min(1, 960 / height));
    if (!reduced) this.angle = (this.angle + Math.min(.05, dt) * .37) % (Math.PI * 2);
    this.turntable.rotation.y = reduced ? -.55 : this.angle;
  }

  dispose(): void {
    this.root.removeFromParent();
    this.turntable.clear();
    this.resources.dispose();
  }
}
