import {
  CanvasTexture,
  LessEqualCompare,
  LinearFilter,
  DepthTexture,
  DoubleSide,
  DynamicDrawUsage,
  InstancedMesh,
  Matrix4,
  Mesh,
  OrthographicCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderer,
  WebGLRenderTarget,
  type BufferGeometry,
} from 'three';
import { clamp, Carve, type V } from './carve.ts';
import { vertex, canopy, fragment, screenVertex, blur, finish } from './shaders.ts';
import { surface, softwareWebGL } from '../device.ts';
import { patina } from './surfaces.ts';
import { RenderBudget } from './resolution.ts';
import { Trails } from './trails.ts';
import { noise } from './noise.ts';
import { foliage, shadowVertex, shadowFragment } from './foliage.ts';
import type { Brook } from './brook.ts';
import { Plumes } from './particles.ts';

type Builder = (g: Carve) => void;
type Batch = { mesh: InstancedMesh; used: number };
type Lamp = { v: Vector4; weight: number };
export type Height = (x: number, z: number) => number;
export interface Atmosphere {
  night: number;
  mist?: number;
  wet?: number;
  wind?: number;
  veil?: number;
  snow?: boolean;
  portrait?: boolean;
  sun?: V;
}
const target = (w: number, h: number, depth = false) =>
  new WebGLRenderTarget(w, h, {
    depthBuffer: depth,
    depthTexture: depth ? new DepthTexture(w, h) : null,
    stencilBuffer: false,
  });
const background = /*glsl*/ `
uniform vec3 haze;
uniform float dark;
varying vec2 st;
void main(){
  vec3 sky=mix(vec3(.62,.74,.86),vec3(.048,.090,.175),dark);
  float sun=length((st-vec2(.6,.91))*vec2(2.,1.));
  vec3 c=mix(haze,sky,smoothstep(.6,1.,st.y));
  gl_FragColor=vec4(c+vec3(.63,.31,.12)*exp(-sun*4.2)*(1.-.93*dark),1.);
}`;

const uniforms = <T extends Record<string, unknown>>(initial: T) =>
  Object.fromEntries(Object.entries(initial).map(([k, v]) => [k, { value: v }])) as {
    [K in keyof T]: { value: T[K] };
  };
const style = (f: string, values: Record<string, unknown>) =>
  new ShaderMaterial({
    vertexShader: screenVertex,
    fragmentShader: f,
    uniforms: uniforms(values),
    depthTest: false,
    depthWrite: false,
  });
const shadeSize = 2048;
let engine: World | undefined;
export function world() {
  return (engine ??= new World());
}

// A single context follows the game from the frontispiece to the arena and back.
// Static scenery casts from a cached light-space pass. Characters and moving parts
// are streamed in batches, with a separate small depth-aware contact pass.
export class World {
  private gl = new WebGLRenderer({
    canvas: surface,
    alpha: false,
    antialias: false,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: true,
  });
  private scene = new Scene();
  private camera = new OrthographicCamera(-1, 1, 1, -1, 1, 9001);
  private shadowCamera = new OrthographicCamera(-1, 1, 1, -1, 1, 6400);
  private foliage = foliage();
  private sunMaterial = new ShaderMaterial({
    vertexShader: shadowVertex,
    fragmentShader: shadowFragment,
    uniforms: uniforms({ foliage: this.foliage }),
    side: DoubleSide,
    colorWrite: false,
  });
  private grain = noise();
  private patina = patina();
  private shade = target(shadeSize, shadeSize, true);
  private cast = target(1024, 1024, true);
  private castCamera = new OrthographicCamera(-1, 1, 1, -1, 1, 5000);
  private actors = new Scene();
  private image = target(2, 2, true);
  private silhouettes = target(2, 2, true);
  drawingFigure = false;
  private small = target(2, 2);
  private bloom = target(2, 2);
  private quad = new Mesh(
    new PlaneGeometry(2, 2),
    style(blur, {
      image: null,
      bright: true,
      offset: new Vector2(),
      depthMap: this.image.depthTexture,
      density: this.grain,
      shade: this.shade.depthTexture,
      viewToLight: new Matrix4(),
      clouds: new Vector4(),
      rayTime: 0,
    }),
  );
  private filter = this.quad.material;
  private post = style(finish, {
    image: this.image.texture,
    depthMap: this.image.depthTexture,
    bodies: this.silhouettes.depthTexture,
    fighters: this.silhouettes.texture,
    watch: [new Vector2(), new Vector2()],
    glow: this.bloom.texture,
    grain: this.grain,
    delta: new Vector2(1, 1),
    time: 0,
    night: 0,
    portrait: 0,
    veil: 0,
    hurt: 0,
    film: 0.006,
    scale: 1,
    upscale: 0,
  });
  private sky = style(background, { haze: new Vector3(), dark: 0 });
  private background = new Mesh(this.quad.geometry, this.sky);
  private scenery = new Scene();
  readonly trails = new Trails();
  readonly shadow = new Plumes(false, 1);
  readonly dust = new Plumes(false, 2);
  readonly sparks = new Plumes(true, 3);
  private batches = new Map<string, Batch>();
  private lamps: Lamp[] = [];
  private staticLamps: Lamp[] = [];
  private ground?: CanvasTexture;
  private key: unknown;
  private dirty = true;
  private budget!: RenderBudget;
  private available = true;
  private sun = new Vector3();
  private lens = new Vector3();
  private focus = new Vector3();
  private haze = new Vector3();
  private watch = [new Vector3(), new Vector3()];
  private fires = Array.from({ length: 8 }, () => new Vector4());
  private settings = uniforms({
    t: 0,
    wind: 0,
    dark: 0,
    rain: 0,
    fog: 0,
    falloff: 0.0015,
    sun: this.sun,
    sky: new Vector3(),
    bounce: new Vector3(),
    sunlight: new Vector3(),
    haze: this.haze,
    eye: this.lens,
    focus: this.focus,
    fires: this.fires,
    slab: new Vector4(),
    foliage: this.foliage,
    limestone: this.patina.limestone,
    timber: this.patina.timber,
    grain: this.grain,
    land: null as CanvasTexture | null,
    shade: this.shade.depthTexture,
    texel: 1 / shadeSize,
    sunMatrix: new Matrix4(),
    castMatrix: new Matrix4(),
    castMap: this.cast.depthTexture,
    castWeight: 1,
    castBias: 0,
  });
  private material = new ShaderMaterial({
    vertexShader: vertex,
    fragmentShader: fragment,
    uniforms: this.settings,
    side: DoubleSide,
  });
  private vegetation = new ShaderMaterial({
    vertexShader: vertex,
    fragmentShader: canopy,
    uniforms: this.settings,
    side: DoubleSide,
  });
  private decoration: Mesh[] = [];
  private software = false;
  readonly canvas = this.gl.domElement;
  readonly cosPitch = () => Math.cos(this.pitch);
  readonly sinPitch = () => Math.sin(this.pitch);
  pitch = 0.81;
  scale = 1;
  w = 0;
  h = 0;
  brook?: Brook;
  time = 0;
  hurt = 0;
  groundY: Height = () => 0;
  private settingsNow: Atmosphere = { night: 0 };
  private configureQuality() {
    this.software = softwareWebGL(this.gl.getContext());
    this.budget = new RenderBudget(this.software);
    if (this.software) this.shade.setSize(1536, 1536);
    for (const map of [this.shade, this.cast]) {
      const depth = map.depthTexture!;
      depth.compareFunction = LessEqualCompare;
      depth.magFilter = depth.minFilter = LinearFilter;
    }
    // WebGL validates every active shadow sampler before drawing, even if
    // castWeight skips its reads. The software path never renders this.cast
    // so bind the populated scenery depth map to both samplers there.
    this.settings.castMap.value = (this.software ? this.shade : this.cast).depthTexture;
    this.settings.castWeight.value = this.software ? 0 : 1;
    this.settings.texel.value = 1 / this.shade.width;
    // Edge smoothing is resolved after lighting. Keep a single depth
    // sample for the silhouettes and horizon passes.
  }
  constructor() {
    this.configureQuality();
    if (__JUNAK_HOSTED__) {
      const patch = (window as Window & { patch?: EventTarget & { quality?: string } }).patch;
      const quality = () => {
        const level = patch?.quality;
        this.canvas.dataset.quality = level ?? 'auto';
        this.limit = level === 'low' ? 0.75 : level === 'medium' ? 1 : Infinity;
        const size = level === 'low' ? 1024 : this.software || level === 'medium' ? 1536 : shadeSize;
        this.shade.setSize(size, size);
        this.settings.texel.value = 1 / size;
        this.dirty = true;
        if (this.w && this.h) this.resize(this.w, this.h);
      };
      patch?.addEventListener?.('qualitychange', quality);
      quality();
    }
    this.canvas.className = 'd-stage';
    this.canvas.ariaHidden = 'true';
    this.scene.add(
      this.scenery,
      this.actors,
      this.shadow.mesh,
      this.trails.mesh,
      this.dust.mesh,
      this.sparks.mesh,
      this.background,
    );
    this.quad.frustumCulled = this.background.frustumCulled = false;
    this.background.renderOrder = -100;
    this.canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.available = false;
      // Give the game a chance to pause and checkpoint before another turn.
      window.dispatchEvent(new Event('diorama-lost'));
    });
    this.canvas.addEventListener('webglcontextrestored', () => {
      this.dirty = true;
      this.available = true;
      window.dispatchEvent(new Event('resize'));
    });
  }
  mount(
    parent: HTMLElement,
    w: number,
    h: number,
    content: unknown,
    atmosphere: Atmosphere,
    height: Height,
    build: (v: World) => void,
  ) {
    if (this.canvas.parentElement !== parent) parent.prepend(this.canvas);
    this.resize(w, h);
    if (this.key === content) return;
    this.clear();
    this.settingsNow = atmosphere;
    this.groundY = height;
    this.setLight(atmosphere);
    build(this);
    this.key = content;
    this.dirty = true;
  }
  private clear() {
    for (const mesh of this.decoration) {
      mesh.geometry.dispose();
    }
    this.decoration = [];
    this.scenery.clear();
    for (const { mesh } of this.batches.values()) {
      mesh.geometry.dispose();
      mesh.dispose();
      this.actors.remove(mesh);
    }
    this.batches.clear();
    this.staticLamps.length = this.lamps.length = 0;
    this.settings.land.value = null;
    if (this.ground) {
      this.ground.dispose();
      this.ground.image.width = 1;
      this.ground.image.height = 1;
      this.ground = undefined;
    }
  }
  private limit = Infinity;
  private resize(w: number, h: number) {
    this.w = w;
    this.h = h;
    const pixel = Math.min(this.limit, this.budget.scale(w, h, window.devicePixelRatio));
    const pw = Math.max(2, Math.round(w * pixel)),
      ph = Math.max(2, Math.round(h * pixel));
    if (this.image.width === pw && this.image.height === ph) return;
    this.gl.setSize(pw, ph, false);
    this.image.setSize(pw, ph);
    this.silhouettes.setSize(Math.ceil(pw * 0.75), Math.ceil(ph * 0.75));
    const smallW = Math.max(1, pw >> 2),
      smallH = Math.max(1, ph >> 2);
    this.bloom.setSize(smallW, smallH);
    this.small.setSize(smallW, smallH);
    this.post.uniforms.delta.value.set(1 / pw, 1 / ph);
    this.post.uniforms.upscale.value = clamp((1 - pw / w) * 2.1);
  }
  private setLight(a: Atmosphere) {
    const u = this.settings,
      k = clamp(a.night),
      night = (x: V, z: V) => new Vector3(...x).lerp(new Vector3(...z), k);
    this.sun.fromArray(a.sun ?? [0.73, 1, -0.54]).normalize();
    u.sky.value.copy(night([0.208, 0.325, 0.535], [0.09, 0.153, 0.315]));
    u.bounce.value.copy(night([0.221, 0.156, 0.181], [0.105, 0.081, 0.126]));
    u.sunlight.value.copy(night([1.34, 1.039, 0.698], [0.4, 0.579, 0.945]));
    this.haze.copy(night([0.81, 0.813, 0.872], [0.239, 0.355, 0.562]));
    this.sky.uniforms.haze.value = this.haze;
    this.sky.uniforms.dark.value = k;
    u.dark.value = k;
    u.wind.value = a.wind ?? 1;
    u.rain.value = a.wet ?? 0;
    u.fog.value = a.mist ?? 0.35;
    u.falloff.value = a.portrait ? 0.0021 : 0.00117;
    this.post.uniforms.veil.value = a.veil ?? 0;
    this.post.uniforms.night.value = k;
    this.post.uniforms.portrait.value = a.portrait ? 1 : 0;
  }
  lightBox(x: number, y: number, z: number, r: number) {
    const c = this.shadowCamera;
    c.position
      .copy(this.sun)
      .multiplyScalar(3100)
      .add(new Vector3(x, y, z));
    c.lookAt(x, y, z);
    c.top = c.right = r;
    c.bottom = c.left = -r;
    c.updateProjectionMatrix();
    c.updateMatrixWorld();
    this.settings.sunMatrix.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse);
    this.dirty = true;
  }
  landscape(image: HTMLCanvasElement, x: number, z: number, w: number, h: number) {
    const tex = new CanvasTexture(image);
    tex.flipY = false;
    tex.anisotropy = this.software ? 1 : 4;
    this.settings.slab.value.set(x, z, 1 / w, 1 / h);
    this.ground = tex;
    this.settings.land.value = tex;
  }
  fixed(source: Builder | BufferGeometry) {
    let geo: BufferGeometry;
    if (typeof source === 'function') {
      const b = new Carve();
      source(b);
      if (!b.count) return;
      geo = b.done();
    } else geo = source;
    const mesh = new Mesh(geo, geo.groups.length ? [this.material, this.vegetation] : this.material);
    if (typeof source !== 'function') mesh.renderOrder = 5;
    mesh.matrixAutoUpdate = false;
    this.decoration.push(mesh);
    this.scenery.add(mesh);
    return mesh;
  }
  put(key: string, matrix: Matrix4, make: Builder) {
    let batch = this.batches.get(key);
    if (!batch) {
      const b = new Carve();
      make(b);
      const mesh = new InstancedMesh(b.done(), this.material, 8);
      mesh.instanceMatrix.setUsage(DynamicDrawUsage);
      mesh.frustumCulled = false;
      if (this.drawingFigure) mesh.layers.enable(1);
      this.batches.set(key, (batch = { mesh, used: 0 }));
      this.actors.add(mesh);
    }
    if (batch.used === batch.mesh.instanceMatrix.count) {
      const old = batch.mesh;
      const mesh = new InstancedMesh(old.geometry, this.material, batch.used * 2);
      mesh.instanceMatrix.setUsage(DynamicDrawUsage);
      mesh.frustumCulled = false;
      if (this.drawingFigure) mesh.layers.enable(1);
      mesh.instanceMatrix.array.set(old.instanceMatrix.array);
      this.actors.remove(old);
      old.dispose();
      this.actors.add(mesh);
      batch.mesh = mesh;
    }
    batch.mesh.setMatrixAt(batch.used++, matrix);
  }
  lamp(x: number, y: number, z: number, r: number, permanent = false, weight = 1) {
    (permanent ? this.staticLamps : this.lamps).push({ v: new Vector4(x, y, z, r), weight });
  }
  guard(x: number, y: number, z: number, n = 0) {
    this.watch[n].set(x, y, z);
  }
  contact(x: number, y: number, z: number, r: number, stretch = 0.8, dark = 0.64) {
    this.shadow.add(x, y + 1.8, z, r * 1.19, r * stretch, 0x0a0810, dark, -1.7, 0, true);
    this.shadow.add(
      x + r * 0.32,
      y + 2,
      z + r * 0.35,
      r * 1.7,
      r * 0.8,
      0x0e101b,
      dark * 0.54,
      -2,
      0.61,
      true,
    );
  }
  start(t: number, x: number, y: number, z: number, scale: number, pitch: number, low = false) {
    this.time = t;
    this.brook = undefined;
    this.trails.clear();
    this.hurt = 0;
    this.settings.t.value = t;
    this.post.uniforms.time.value = t;
    this.settings.wind.value = low ? 0 : (this.settingsNow.wind ?? 1);
    this.scale = scale;
    this.pitch = pitch;
    this.focus.set(x, y, z);
    this.lens.set(0, Math.sin(pitch), Math.cos(pitch));
    this.camera.position.copy(this.lens).multiplyScalar(4200).add(this.focus);
    this.camera.lookAt(this.focus);
    this.camera.top = (this.h * 0.5) / scale;
    this.camera.right = (this.w * 0.5) / scale;
    this.camera.bottom = -this.camera.top;
    this.camera.left = -this.camera.right;
    this.camera.updateProjectionMatrix();
    this.watch.forEach((p) => p.set(-10000, -10000, -10000));
    for (const b of this.batches.values()) b.used = 0;
    this.shadow.number = this.dust.number = this.sparks.number = 0;
    this.lamps.length = 0;
  }
  xy(x: number, y: number, z: number) {
    return {
      x: this.w * 0.5 + (x - this.focus.x) * this.scale,
      y: this.h * 0.5 + ((z - this.focus.z) * this.lens.y - (y - this.focus.y) * this.lens.z) * this.scale,
    };
  }
  pick(px: number, py: number) {
    const x = this.focus.x + (px - this.w * 0.5) / this.scale,
      z = this.focus.z + (py - this.h * 0.5) / this.scale / this.lens.y;
    let y = z;
    const tilt = this.lens.z / this.lens.y;
    // Walk a ray to the height surface. A Newton correction keeps picking
    // accurate on steep steps where fixed point iteration would oscillate.
    // At the toe of a bridge the apparent slope can approach the camera
    // angle. Allow a few more corrections there; flat ground exits in two.
    for (let i = 0; i < 14; i++) {
      const h = this.groundY(x, y);
      const error = y - z - (h - this.focus.y) * tilt;
      if (Math.abs(error) < 0.0003) break;
      const slope = (this.groundY(x, y + 0.25) - h) * 4;
      y -= error / Math.max(0.51, 1 - slope * tilt);
    }
    return { x, y };
  }
  visible(x: number, y: number, z: number, r: number) {
    const a = this.xy(x, y, z);
    r *= this.scale;
    return a.x >= -r && a.x <= this.w + r && a.y >= -r && a.y <= this.h + r;
  }
  end(dt = 0) {
    this.trails.finish();
    if (!this.available) return;
    // Resizing clears the canvas. Do this before drawing, including the
    // last frame before a level-up, pause or victory.
    if (this.budget.observe(dt, this.image.width, this.image.height)) this.resize(this.w, this.h);
    const gl = this.gl;
    if (this.dirty) {
      this.scenery.overrideMaterial = this.sunMaterial;
      gl.setRenderTarget(this.shade);
      gl.render(this.scenery, this.shadowCamera);
      this.scenery.overrideMaterial = null;
      this.dirty = false;
    }
    for (const { used, mesh } of this.batches.values()) {
      mesh.visible = used > 0;
      mesh.count = used;
      if (used) {
        mesh.instanceMatrix.clearUpdateRanges();
        mesh.instanceMatrix.addUpdateRange(0, used * 16);
        mesh.instanceMatrix.needsUpdate = true;
      }
    }
    // Light-space depth for the moving pieces only. Snap the focus to a
    // texel so fine shadows on a scabbard stay stable while panning.
    if (!this.software) {
      const c = this.castCamera,
        r = (Math.max(this.w, 1.31 * this.h) * 0.72) / this.scale;
      const snap = (2 * r) / this.cast.width;
      const p = this.focus.clone().divideScalar(snap).round().multiplyScalar(snap);
      c.position.copy(this.sun).multiplyScalar(2250).add(p);
      c.lookAt(p);
      c.top = c.right = r;
      c.bottom = c.left = -r;
      c.updateProjectionMatrix();
      c.updateMatrixWorld();
      this.settings.castMatrix.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse);
      this.settings.castBias.value = snap / 5000;
      this.actors.overrideMaterial = this.sunMaterial;
      gl.setRenderTarget(this.cast);
      gl.render(this.actors, c);
      this.actors.overrideMaterial = null;
    }
    this.shadow.draw();
    this.dust.draw();
    this.sparks.draw();
    const lamps = this.lamps.concat(this.staticLamps);
    const power = ({ v, weight }: Lamp) => {
      const d = Math.hypot(v.x - this.focus.x, (v.z - this.focus.z) * 0.85);
      return (Math.abs(v.w) * weight) / (170 + d);
    };
    lamps.sort((a, b) => power(b) - power(a));
    for (let i = 0; i < this.fires.length; i++) {
      if (lamps[i]) {
        this.fires[i].copy(lamps[i].v);
        if (lamps[i].weight < 1.1) this.fires[i].w *= 0.5 + 0.5 * this.settingsNow.night;
      } else this.fires[i].set(0, 0, 0, 0);
    }
    // Isolate the lit figures and their exact depth for the occlusion pass.
    // Share the animation and lighting of the main view, including capes.
    this.camera.layers.set(1);
    gl.setRenderTarget(this.silhouettes);
    gl.render(this.actors, this.camera);
    this.camera.layers.set(0);
    for (const [i, point] of this.watch.entries()) {
      const p = this.xy(point.x, point.y, point.z);
      this.post.uniforms.watch.value[i].set(p.x / this.w, 1 - p.y / this.h);
    }
    gl.setRenderTarget(this.image);
    gl.render(this.scene, this.camera);
    this.quad.material = this.filter;
    const u = this.filter.uniforms;
    // Use the otherwise spare alpha channel of the narrow bloom pass
    // to accumulate illumination through the air in front of the surface.
    u.viewToLight.value
      .copy(this.settings.sunMatrix.value)
      .multiply(this.camera.matrixWorld)
      .multiply(this.camera.projectionMatrixInverse);
    u.clouds.value.set(
      this.shadowCamera.right * 2,
      this.focus.y,
      this.lens.y,
      this.settingsNow.portrait ? 1 : 0,
    );
    u.rayTime.value = this.time;
    u.bright.value = true;
    u.image.value = this.image.texture;
    u.offset.value.set(1 / this.small.width, 0);
    gl.setRenderTarget(this.small);
    gl.render(this.quad, this.camera);
    u.bright.value = false;
    u.image.value = this.small.texture;
    u.offset.value.set(0, 1 / this.small.height);
    gl.setRenderTarget(this.bloom);
    gl.render(this.quad, this.camera);
    this.quad.material = this.post;
    this.post.uniforms.hurt.value = this.hurt;
    this.post.uniforms.scale.value = (this.scale * this.image.width) / this.w;
    gl.setRenderTarget(null);
    gl.render(this.quad, this.camera);
  }
}
