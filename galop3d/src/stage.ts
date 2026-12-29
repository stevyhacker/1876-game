import { hurdles } from './hurdles.ts';
import {
  Sprite,
  PointLight,
  DirectionalLight,
  Fog,
  HemisphereLight,
  Mesh,
  PlaneGeometry,
  MeshBasicMaterial,
  PCFSoftShadowMap,
  PerspectiveCamera,
  Scene,
  WebGLRenderer,
  CanvasTexture,
  InstancedMesh,
  Object3D,
  Vector3,
  type Material,
} from 'three';
import { clamp, disposeTree, group, mix, seed } from '../../katun3d/src/geometry.ts';
import type { Race } from '../../v3/src/race.ts';
import type { JumpReplay } from './replay.ts';
import { mount } from './mount.ts';
import { paint, terrain } from './paint.ts';
import { scenery, skies, sky, slope } from './landscape.ts';

function gradient(dust = false) {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d')!,
    radial = ctx.createRadialGradient(32, 32, 1, 32, 32, 32);
  radial.addColorStop(0, dust ? '#ffffffff' : '#1c120bc0');
  radial.addColorStop(0.48, dust ? '#ffffff6a' : '#2e160e77');
  radial.addColorStop(1, dust ? '#ffffff00' : '#31170900');
  ctx.fillStyle = radial;
  ctx.fillRect(0, 0, 64, 64);
  return new CanvasTexture(c);
}
export function stage(canvas: HTMLCanvasElement) {
  const renderer = new WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
    alpha: false,
  });
  const camera = new PerspectiveCamera(52, 1, 0.1, 490);
  const coarse = matchMedia('(pointer:coarse)').matches;
  const motion = matchMedia('(prefers-reduced-motion:reduce)');
  const scene = new Scene(),
    background = group(scene),
    world = group(scene),
    horses = group(scene);
  const torchLights = [-1, 1].map(() => {
    const light = new PointLight(0xff6c1d, 24, 9, 1.4);
    return light;
  });
  const daylight = new HemisphereLight(0xfff4de, 0xd8a589, 1.54);
  const key = new DirectionalLight(0xffcf95, 2.17);
  const rim = new DirectionalLight(0xffe3b2, 1.11);
  rim.position.set(3, 3, -5);
  key.castShadow = true;
  key.shadow.mapSize.setScalar(coarse ? 1024 : 1536);
  Object.assign(key.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 70 });
  key.shadow.bias = -0.00037;
  key.shadow.normalBias = 0.025;
  key.shadow.radius = 2;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;
  scene.add(daylight, key, key.target, rim);
  let scale = 1,
    slow = 0,
    lastW = 0,
    lastH = 0;
  function resize() {
    const w = innerWidth,
      h = innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(
      Math.min(devicePixelRatio, coarse ? 1.42 : 1.75, Math.sqrt(2300000 / (w * h))) * scale,
    );
    renderer.setSize(w, h, false);
    lastW = w;
    lastH = h;
  }
  resize();
  const breeze = { value: 0 };
  const stone = terrain(breeze),
    coat = paint(0.52),
    shadow = new MeshBasicMaterial({ map: gradient(), transparent: true, depthWrite: false }),
    ghost = paint();
  ghost.color.set(0x88eaf5);
  ghost.transparent = true;
  ghost.opacity = 0.33;
  ghost.depthWrite = false;
  const random = seed(343);
  const dustMat = new MeshBasicMaterial({
    color: 0xffde97,
    transparent: true,
    opacity: 0.41,
    map: gradient(true),
    depthWrite: false,
  });
  const dust = new InstancedMesh(new PlaneGeometry(1, 1), dustMat, 108);
  dust.frustumCulled = false;
  scene.add(dust);
  const clouds = Array.from({ length: 108 }, () => ({
      side: random() - 0.5,
      size: random() * 0.09 + 0.034,
      t: random(),
    })),
    puff = new Object3D();
  const location = new Vector3();
  let selected = -1,
    decorate: ReturnType<typeof scenery>,
    barriers: ReturnType<typeof hurdles>,
    actors: ReturnType<typeof mount>[] = [],
    shades: Mesh[] = [];
  let signature = '',
    drift = 0,
    lens = 0,
    clock = 0;
  function clear(node: Object3D) {
    let disposed = false;
    node.traverse((o) => {
      if (o instanceof Sprite && !disposed) {
        o.material.map?.dispose();
        o.material.dispose();
        disposed = true;
      }
      if (o instanceof Mesh && !([stone, coat, shadow, ghost] as Material[]).includes(o.material))
        o.material.dispose();
    });
    disposeTree(node);
  }
  function set(g: Race) {
    if (g.index !== selected) {
      clear(world);
      clear(background);
      selected = g.index;
      const night = selected === 2,
        weather = skies[selected];
      for (const light of torchLights)
        if (night) scene.add(light);
        else light.removeFromParent();
      key.color.set(weather[3]);
      key.intensity = night ? 1.26 : 2.23;
      rim.intensity = night ? 0.66 : 1.08;
      daylight.color.set(night ? 0xadc1ff : 0xfff8ec);
      daylight.intensity = night ? 0.78 : 1.25;
      dustMat.color.set(night ? 0x7184bf : 0xffd49b);
      sky(background, selected);
      scene.fog = new Fog(weather[2], night ? 12 : 26, night ? 86 : 128);
      decorate = scenery(world, g.track, stone);
      barriers = hurdles(world, g.track, stone);
    }
    const sig = (g.trial ? 'trial:' : 'race:') + g.pack.map((r) => r.coat).join();
    if (sig !== signature) {
      clear(horses);
      signature = sig;
      actors = g.pack.map((r) => mount(horses, g.trial && r.id ? ghost : coat, r.coat, r.id));
      shades = actors.map(() => {
        const m = new Mesh(new PlaneGeometry(1.67, 2.81), shadow);
        horses.add(m);
        return m;
      });
    }
    drift = g.player.x;
    lens = 0;
  }
  function draw(g: Race, menu: boolean, dt: number, replay?: ReturnType<JumpReplay['sample']>) {
    if (lastW !== innerWidth || lastH !== innerHeight) resize();
    if (!menu && dt > 0.042 && scale > 0.64) {
      if (++slow > 36) {
        scale *= 0.83;
        slow = 0;
        resize();
      }
    } else slow = Math.max(0, slow - 1);
    if (!motion.matches || !menu) clock += dt;
    breeze.value = motion.matches ? 0 : clock;
    const r = g.track,
      p = replay?.rider ?? g.player,
      d = p.d,
      base = r.rise(d),
      x = r.bend(d) + p.x;
    // The side camera crosses neighbouring lanes. Pickups between it and
    // the horse would cover the rider in a close-up.
    decorate(d, clock, replay ? r.shoes.length : p.shoe);
    barriers(g, d, !!replay, motion.matches);
    const narrow = camera.aspect < 0.9;
    for (const [i, racer] of g.pack.entries()) {
      const h = i ? racer : p,
        actor = actors[i],
        root = actor.root;
      root.visible = shades[i].visible =
        ((!menu && !replay) || !i) &&
        h.d > d - 8 &&
        h.d < d + 93 &&
        (!g.trial || !i || Math.hypot(p.x - h.x, p.d - h.d) > 0.65);
      if (!root.visible) continue;
      const grade = Math.atan((r.rise(h.d + 1) - r.rise(h.d - 1)) / 2);
      const yaw = Math.PI - slope(r, h.d) - Math.atan2(h.vx * 0.63, Math.max(h.speed, 8));
      root.position.set(r.bend(h.d) + h.x, r.rise(h.d) + h.height, -h.d);
      root.rotation.set(-grade, yaw, 0, 'YXZ');
      actor.pose(h, clock);
      const shadow = shades[i];
      shadow.position.set(root.position.x, r.rise(h.d) + 0.06, -h.d);
      shadow.rotation.set(-Math.PI / 2 - grade, yaw, 0, 'YXZ');
      shadow.scale.setScalar(Math.max(0.33, 1 - 0.38 * h.height));
    }
    const pull = motion.matches ? 0 : Math.sin(clock * 0.28);
    if (menu) {
      const dist = narrow ? Math.max(6.58, 2.82 / camera.aspect) : 5.11;
      const yaw = 0.937 + pull * 0.068;
      camera.fov = narrow ? 57 : 41;
      camera.position.set(-Math.sin(yaw) * dist, 1.62 + 0.065 * pull, -Math.cos(yaw) * dist);
      camera.lookAt(0, narrow ? 1.03 : 1.26, 0);
      camera.setViewOffset(
        lastW,
        lastH,
        narrow ? 0 : -lastW * 0.178,
        narrow ? lastH * 0.044 : 0,
        lastW,
        lastH,
      );
    } else if (replay) {
      if (camera.view?.enabled) camera.clearViewOffset();
      // Keep the lens inside the rails, including a jump from an outer lane.
      const u = replay.progress;
      const arc = motion.matches ? 0 : -0.81 + 1.39 * u;
      const offset = 5.4 * Math.sin(arc);
      const side = clamp(p.x + replay.side * 5.4 * Math.cos(arc), -5.32, 5.32);
      camera.position.set(r.bend(d - offset) + side, base + 1.22 + 0.42 * p.height, -d + offset);
      camera.lookAt(x, base + 1.29 + 0.76 * p.height, -d - 0.2);
      const distance = Math.max(1, Math.hypot(camera.position.x - x, offset));
      camera.fov = (Math.atan(Math.max(2.18, 2.19 / camera.aspect) / distance) * 360) / Math.PI;
    } else {
      if (camera.view?.enabled) camera.clearViewOffset();
      const motionScale = motion.matches ? 0 : 1;
      // Ease the lens through a penalty even when forward speed halves in one tick.
      lens = mix(lens, clamp((p.speed - 13) / 7), 1 - Math.exp(-dt * 7.6));
      const boost = lens * motionScale;
      drift = mix(drift, p.x, 1 - Math.exp(-dt * 6.8));
      const away = narrow ? 8.25 : 7.11;
      const yaw = slope(r, d + 2);
      const side = drift * (narrow ? 0.93 : 0.68);
      camera.fov = (narrow ? 64 : 53) + boost * 3.6;
      camera.position.set(
        r.bend(d) + side - Math.tan(yaw) * away,
        base + (narrow ? 4.07 : 3.22) + p.height * 0.36 + boost * 0.22,
        -d + away,
      );
      location.set(
        r.bend(d + 11) + side * 0.84,
        r.rise(d + 11) + (narrow ? -0.29 : 0.35) + p.height * 0.11,
        -d - 11,
      );
      camera.lookAt(location);
      camera.rotateZ(-0.009 * p.vx * motionScale);
    }
    camera.updateProjectionMatrix();
    background.position.copy(camera.position);
    key.target.position.set(x, base, -d - 3);
    key.position.set(x - 18, base + (selected === 1 || selected === 3 ? 15 : 22), -d + (menu ? -14 : 8));
    if (selected === 2) {
      const row = 8 * Math.ceil(d / 8);
      torchLights.forEach((light, i) => {
        light.position.set(r.bend(row) + (i ? 1 : -1) * 5.79, r.rise(row) + 1.92, -row);
        light.intensity = 41 * (1 + 0.036 * Math.sin(clock * 21 + i)) * Math.sin((Math.PI * (row - d)) / 8);
      });
    }
    let count = 0;
    if (!menu && !motion.matches)
      for (const [i, c] of clouds.entries()) {
        const h = replay ? p : g.pack[i % g.pack.length];
        if (h.wet > 0.53 || h.height > 0.24 || h.speed < 4 || !actors[h.id].root.visible || (g.trial && h.id))
          continue;
        const f = (c.t + clock * (1.43 + c.size)) % 1,
          z = h.d - 0.73 - f * h.speed * 0.47;
        puff.position.set(h.x + r.bend(z) + c.side * (0.53 + f * 1.86), r.rise(z) + 0.089 + f * 0.61, -z);
        puff.quaternion.copy(camera.quaternion);
        puff.scale.setScalar(c.size * (1 - f * f) * 5.9);
        puff.updateMatrix();
        dust.setMatrixAt(count++, puff.matrix);
      }
    dust.count = count;
    dust.instanceMatrix.needsUpdate = true;
    renderer.render(scene, camera);
  }
  return { set, draw };
}
