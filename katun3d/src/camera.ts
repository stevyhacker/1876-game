import { PerspectiveCamera, Vector3 } from 'three';
import { clamp, mix, pi } from './geometry.ts';
import { Walker, cameraRange, damp, rotateTo, type Here } from './path.ts';
import { type Hit, type Land } from './land.ts';

const initialAngle = -0.57;
const farmFov = 27;
const farmTilt = 0.741;
// Use a longer lens to bring the near and far edges of the farm closer
// in scale. Preserve the original span for panning, zoom and plot labels.
const setback = Math.tan((35 * pi) / 360) / Math.tan((farmFov * pi) / 360);
export class Eyes {
  cam: PerspectiveCamera;
  l: Land;
  person = new Walker();
  walking = false;
  speed = false;
  hits: Hit[] = [];
  keys = new Set<string>();
  stick = { x: 0, z: 0 };
  x = 0;
  z = 0;
  yaw = initialAngle;
  tilt = farmTilt;
  zoom = 1;
  back = 5.11;
  look = 0.096;
  heading = 0.162;
  focus = new Vector3();
  aim = new Vector3();
  position = new Vector3();
  scale = 60;
  private temp = new Vector3();
  private aimYaw = initialAngle;
  private aimPitch = farmTilt;
  private arm = 5.11;
  private fov = farmFov;
  private lastMode = false;
  private upright = false;
  private fitWidth = 1;
  private fitHeight = 1;
  constructor(camera: PerspectiveCamera, l: Land) {
    this.cam = camera;
    this.l = l;
  }
  fit() {
    // Look along the valley in portrait. Bias the centre toward the outer
    // resource plots so both banks fit without steepening the camera.
    this.x = this.upright ? 0.5 : 0;
    this.z = this.upright ? -1.2 : 0;
    this.yaw = this.upright ? 1.4 : initialAngle;
    this.tilt = farmTilt;
    this.zoom = 1;
  }
  get maxRange() {
    const width = this.cam.aspect * this.fitWidth;
    const span = this.upright
      ? Math.max(19.53 / width, 25.19 / this.fitHeight)
      : Math.max(28.8 / width, 16.2 / this.fitHeight);
    return span / Math.tan((35 * pi) / 360) + (this.upright ? 14.1 : 10.8);
  }
  get distance() {
    return this.walking ? this.scale : this.scale * setback;
  }
  get direction() {
    return this.walking ? this.heading : this.yaw;
  }
  resize(frame?: { width: number; height: number; left: number; bottom: number; zoomHeight?: number }) {
    const portrait = frame ? (frame.width - frame.left) / frame.height < 0.978 : this.cam.aspect < 0.978;
    this.fitWidth = this.fitHeight = 1;
    if (frame) {
      // Render to the edge of the display. Fit the clickable plots inside
      // the usable area, keeping their projection and touch rays aligned.
      const { width, height, left } = frame;
      // Portrait fit already reserves room along the banks. The wider
      // view needs half a touch target below the southernmost building.
      const top = portrait ? 0 : 6;
      const zoom = frame.zoomHeight ?? 0;
      const bottom = frame.bottom + (portrait ? Math.max(0, zoom + 22 - height * 0.13) : zoom + 22);
      this.fitWidth = Math.max(0.5, 1 - (left + (portrait ? 0 : 36)) / width);
      this.fitHeight = Math.max(0.5, 1 - (bottom + top) / height);
      this.cam.setViewOffset(width, height, -left / 2, (bottom - top) / 2, width, height);
    } else if (this.cam.view?.enabled) this.cam.clearViewOffset();
    if (this.upright !== portrait) {
      this.upright = portrait;
      this.fit();
    }
    this.scale = this.maxRange / this.zoom;
  }
  release() {
    this.keys.clear();
    this.stick.x = this.stick.z = 0;
    this.speed = false;
    this.person.stop();
  }
  rotate(x: number, y: number) {
    if (this.walking) {
      this.heading -= x * 0.006;
      this.look = clamp(this.look + y * 0.004, -0.193, 1.112);
    } else {
      this.yaw -= x * 0.006;
      this.tilt = clamp(this.tilt + y * 0.0045, 0.233, 1.466);
    }
  }
  move(x: number, z: number) {
    const a = this.yaw;
    this.x = clamp(this.x + Math.cos(a) * x + Math.sin(a) * z, -38, 44);
    this.z = clamp(this.z + Math.cos(a) * z - Math.sin(a) * x, -29, 26);
  }
  dolly(factor: number) {
    if (this.walking) this.back = clamp(this.back / factor, 1.6, 10);
    else this.zoom = clamp(this.zoom * factor, 0.763, this.maxRange / 5.7);
  }
  toggle(walk: boolean) {
    if (walk === this.walking) return;
    this.walking = walk;
    this.release();
    if (walk) {
      this.heading = -0.11;
      this.look = 0.096;
    }
  }
  update(dt: number, instant = false) {
    const { cam, person: p, keys } = this;
    const { sin, cos } = Math;
    const n = (on: string) => Number(keys.has(on));
    const dx = n('KeyD') + n('ArrowRight') - n('KeyA') - n('ArrowLeft') + this.stick.x;
    const dz = n('KeyS') + n('ArrowDown') - n('KeyW') - n('ArrowUp') + this.stick.z;
    const turn = n('KeyQ') - n('KeyE');
    const a = this.direction;
    const speed = n('ShiftLeft') || n('ShiftRight') || this.speed;
    if (this.walking) {
      this.heading += turn * dt * 2.21;
      if (dx || dz) p.stop();
      p.step(dt, dx * cos(a) + dz * sin(a), dz * cos(a) - dx * sin(a), !!speed, this.l, this.hits);
    } else {
      this.yaw += turn * dt * 1.731;
      this.move(
        dx * dt * this.scale * (speed ? 0.994 : 0.533),
        dz * dt * this.scale * (speed ? 0.994 : 0.533),
      );
    }
    const walk = this.walking;
    const snap = instant || this.lastMode !== walk;
    this.lastMode = walk;
    const v = snap ? 1 : damp(17.2, dt);
    this.aimYaw = rotateTo(this.aimYaw, this.direction, v);
    this.aimPitch = mix(this.aimPitch, walk ? this.look : this.tilt, v);
    const yaw = this.aimYaw,
      pitch = this.aimPitch;
    this.fov = mix(this.fov, walk ? (speed && p.pace > 0.51 ? 60 : 53) : farmFov, v);
    if (Math.abs(cam.fov - this.fov) > 0.001) {
      cam.fov = this.fov;
      cam.updateProjectionMatrix();
    }
    const x = sin(yaw) * cos(pitch),
      y = sin(pitch),
      z = cos(yaw) * cos(pitch);
    if (walk) {
      const height = p.y + 1.61;
      const boom = cameraRange(this.l, this.hits, p, height, x, y, z, this.back);
      this.arm = boom < this.arm ? boom : mix(this.arm, boom, v);
      this.focus.set(p.x, height, p.z);
      this.scale = this.arm;
    } else {
      this.aim.set(this.x, this.l.y(this.x, this.z) + 0.66, this.z);
      this.focus.lerp(this.aim, v);
      this.scale = mix(this.scale, this.maxRange / this.zoom, v);
    }
    this.position.set(x, y, z).multiplyScalar(this.distance).add(this.focus);
    if (!walk) this.position.y = Math.max(this.position.y, this.l.y(this.position.x, this.position.z) + 1.2);
    cam.position.copy(this.position);
    cam.lookAt(this.focus);
    cam.updateMatrixWorld();
  }
  project(x: number, y: number, z: number, w: number, h: number) {
    const v = this.temp.set(x, y, z).project(this.cam);
    return {
      x: (v.x + 1) * w * 0.5,
      y: (1 - v.y) * h * 0.5,
      visible: v.z <= 1 && v.z >= -1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1,
    };
  }
  ground(u: number, v: number): Here | null {
    // Intersect the height function, not a screen-space approximation.
    const o = this.cam.position,
      d = this.temp
        .set(u * 2 - 1, 1 - v * 2, 0.45)
        .unproject(this.cam)
        .sub(o)
        .normalize();
    if (d.y > 0.108) return null;
    let prev = 0;
    for (let t = 0.16; t < this.cam.far; t += Math.min(1.086, 0.21 + t * 0.061)) {
      const x = o.x + t * d.x,
        z = o.z + t * d.z;
      if (o.y + t * d.y <= this.l.walkY(x, z)) {
        let left = prev,
          right = t;
        for (let j = 0; j < 9; j++) {
          const a = (left + right) * 0.5;
          if (o.y + a * d.y <= this.l.walkY(o.x + a * d.x, o.z + a * d.z)) right = a;
          else left = a;
        }
        return { x: o.x + right * d.x, z: o.z + right * d.z };
      }
      prev = t;
    }
    return null;
  }
}
