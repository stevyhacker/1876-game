import {
  AdditiveBlending,
  CanvasTexture,
  Sprite,
  SpriteMaterial,
  Color,
  DoubleSide,
  Mesh,
  MeshBasicMaterial,
  ShaderMaterial,
  SphereGeometry,
  type Object3D,
  type Material,
} from 'three';
import {
  Brush,
  Finish,
  TAU,
  tint,
  seed,
  rgb,
  group,
  disposeTree,
  type V,
} from '../../katun3d/src/geometry.ts';
import { land, pine, beech, rock, blades, flower } from '../../katun3d/src/land.ts';
import { house } from '../../katun3d/src/buildings.ts';
import { LANE, type Route } from '../../v3/src/courses.ts';
import { prepare } from './paint.ts';

export const skies = [
  // zenith, horizon, fog, sunlight, high pasture, dust, sun height
  [0x217cbb, 0xffedbf, 0xc1d5cf, 0xffe0ad, 0x7f9437, 0xcb8b52, 0.48],
  [0x474582, 0xffb573, 0xe49a72, 0xffba73, 0x8d8039, 0xae5d38, 0.24],
  [0x060d31, 0x556498, 0x354364, 0xb5cdff, 0x465b56, 0x866659, 0.39],
  [0x586ebb, 0xffcd92, 0xd69f93, 0xffce87, 0xb39553, 0xd48851, 0.21],
];
export function sky(parent: Object3D, index: number) {
  const [top, base, fog, sun, , , height] = skies[index];
  const dome = new Mesh(
    new SphereGeometry(370, 32, 16),
    new ShaderMaterial({
      side: DoubleSide,
      depthWrite: false,
      uniforms: {
        topColor: { value: new Color(top) },
        base: { value: new Color(base) },
        sun: { value: new Color(sun) },
        elevation: { value: height },
        night: { value: index === 2 ? 1 : 0 },
      },
      vertexShader: `varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 ray;uniform vec3 topColor,base,sun;uniform float night,elevation;
    float hash(vec2 p){return fract(sin(dot(p,vec2(15.13,51.91)))*17432.123);}
    float noise(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
      return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);}
    void main(){
      vec3 dir=normalize(ray);float h=max(dir.y,.001);
      vec3 color=mix(base,topColor,smoothstep(.04,.74,h));
      float d=distance(dir,normalize(vec3(.28,elevation,-1.)));
      vec2 q=dir.xz/(h+.08)*3.;
      float n=noise(q)*.56+noise(q*2.)*.26+noise(q*4.)*.12+noise(q*9.)*.06;
      color=mix(color,mix(sun,vec3(1.),.6),smoothstep(.5,.73,n)*(.83-.76*night)*smoothstep(.05,.23,h));
      color+=sun*(.11/(d+.07)*(1.-night*.85)+1.4*(1.-smoothstep(.044,.046,d)));
      color+=vec3(night*step(.998,hash(floor(dir.xy*230.)))*smoothstep(.13,.35,h));
      gl_FragColor=vec4(color,1.);
      #include <colorspace_fragment>
    }`,
    }),
  );
  parent.add(dome);
  const r = seed(77 + index),
    stone = new Brush();
  for (let band = 0; band < 3; band++) {
    const n = 327,
      offset = r() * 3;
    const ridges = Array.from({ length: n }, (_, i) => {
      const a = (i * TAU) / n,
        crest = Math.pow(0.5 + 0.5 * Math.sin(a * 9 + offset), 3);
      const h =
        (0.186 +
          0.064 * Math.sin(a * 5) +
          0.135 * crest +
          r() * 0.044 +
          0.055 * Math.sin(a * 16 + 1.6) +
          0.021 * Math.cos(a * 47)) *
        (1 - 0.26 * band);
      const radius = 268 - 44 * band - r() * 10;
      return Array.from({ length: 6 }, (_, j) => {
        const y = j === 0 ? -0.13 : h * (j / 5),
          d = radius - (5 - j) * 10 + r() * 6;
        const angle = a + (0.5 - r()) * 0.009;
        return [Math.sin(angle) * d, y * radius, Math.cos(angle) * d] as V;
      });
    });
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < 5; j++) {
        const [a, b] = ridges[i].slice(j),
          [c, d] = ridges[(i + 1) % n].slice(j);
        const pigment = (v: V) => {
          const ratio = v[1] / Math.hypot(v[0], v[2]);
          const rock = band === 2 ? 0x33605d : band === 1 ? 0x495e76 : 0x83768b;
          const snow = band !== 2 && ratio > 0.225 + r() * 0.054;
          return rgb(tint(snow ? 0xfff3d7 : rock, (r() - 0.55) * 0.24), fog, 0.39 + (2 - band) * 0.117);
        };
        const aa = pigment(a),
          bb = pigment(b),
          cc = pigment(c),
          dd = pigment(d);
        stone.tri(a, b, c, aa, bb, cc);
        stone.tri(b, d, c, bb, dd, cc);
      }
    }
  }
  dome.renderOrder = 4;
  const m = stone.mesh(parent, new MeshBasicMaterial({ vertexColors: true, fog: false, side: DoubleSide }));
  prepare(m, false);
  m.renderOrder = 3;
}

export const slope = (r: Route, d: number) => Math.atan((r.bend(d + 1) - r.bend(d - 1)) * 0.5);
const lift = (x: number, d: number) =>
  Math.max(0, Math.abs(x) - 7) *
  (0.18 + 0.12 * Math.sin(d * 0.061 + x * 0.089) + 0.079 * Math.cos(x * 0.126 + d * 0.074));
function coursePoint(r: Route, x: number, d: number, h = 0): V {
  return [x + r.bend(d), r.rise(d) + lift(x, d) + h, -d];
}

export function scenery(parent: Object3D, route: Route, mat: Material) {
  const l = land(route.index === 1 || route.index === 3 ? 2 : 1);
  const light = skies[route.index],
    dirt = light[5],
    grass = light[4];
  // One shared glow atlas for all the torches on the moonlit course.
  const lights: Sprite[] = [];
  if (route.index === 2) {
    const cn = document.createElement('canvas');
    cn.width = cn.height = 64;
    const ctx = cn.getContext('2d')!,
      radial = ctx.createRadialGradient(32, 32, 1, 32, 32, 32);
    radial.addColorStop(0, '#ff9b46ef');
    radial.addColorStop(0.28, '#e6441e88');
    radial.addColorStop(1, '#c3320e00');
    ctx.fillStyle = radial;
    ctx.fillRect(0, 0, 64, 64);
    const mat = new SpriteMaterial({
      map: new CanvasTexture(cn),
      blending: AdditiveBlending,
      transparent: true,
      depthWrite: false,
    });
    for (let i = 0; i < 26; i++) {
      const sprite = new Sprite(mat);
      parent.add(sprite);
      lights.push(sprite);
    }
  }
  const homestead = new Brush();
  house(homestead, l, 'home', 1, true);
  const chunks = new Map<number, Object3D>();
  const chunkSize = 32;
  const crowd = [0x9c2928, 0x283951, 0x4b6858, 0x70405c, 0x4c2632, 0x355368].map((coat, i) => {
    const b = new Brush(),
      scarf = i % 2,
      hair = i === 4 ? 0x665042 : 0x331e1b;
    const skin = i % 3 === 1 ? 0xe8a677 : 0xc78359,
      linen = i === 5 ? 0xaba8ad : 0xffe6c0;
    if (scarf)
      b.lathe(
        [
          [0.09, 0.308, 0.24],
          [0.169, 0.309, 0.24],
          [0.205, 0.3, 0.229],
          [0.84, 0.148, 0.13],
        ],
        [coat, 0xd89836, linen],
        8,
        0.12,
      );
    b.lathe(
      [
        [0.654, 0.181, 0.147],
        [0.752, 0.17, 0.136],
        [0.832, 0.154, 0.13],
        [1.12, 0.214, 0.148],
        [1.173, 0.207, 0.128],
        [1.222, 0.088, 0.079],
      ],
      [coat, 0xd59635, coat, coat, linen],
      7,
    );
    b.lathe(
      [
        [1.19, 0.069, 0.062],
        [1.247, 0.066, 0.077, 0, 0.034],
        [1.33, 0.112, 0.12, 0, 0.015],
        [1.443, 0.122, 0.116],
        [1.485, 0.099, 0.119],
      ],
      [skin, scarf ? skin : hair, skin, skin],
      7,
    );
    b.oval(0, 1.34, 0.135, 0.021, 0.036, 0.032, skin, 5, 3);
    if (scarf) {
      b.lathe(
        [
          [1.135, 0.163, 0.085, 0, -0.086],
          [1.36, 0.135, 0.13, 0, -0.034],
          [1.477, 0.142, 0.144],
          [1.52, 0.076, 0.1],
        ],
        0xb92728,
        7,
      );
    } else {
      b.rod([0, 1.429, 0], [0, 1.524, 0], 0.136, 0.13, 0x211e25, 8, 0xc01f1f);
      b.oval(0, 1.308, 0.125, 0.069, 0.02, 0.02, hair, 6, 3);
    }
    for (const side of [-1, 1]) {
      if (!scarf) {
        b.rod([side * 0.09, 0, 0], [side * 0.102, 0.38, 0], 0.068, 0.08, 0x4f2921, 5);
        b.rod([side * 0.102, 0.363, 0], [side * 0.081, 0.719, 0], 0.086, 0.113, 0x242b41, 6);
      }
      b.oval(side * 0.051, 1.38, 0.119, 0.017, 0.011, 0.016, hair, 5, 3);
      b.rod([side * 0.155, 1.143, 0.097], [side * 0.08, 0.838, 0.113], 0.015, 0.011, 0xe6a741, 4);
      const raised = side === (i % 3 ? 1 : -1) || i === 4;
      const elbow: V = [side * (raised ? 0.316 : 0.246), raised ? 1.223 : 0.932, 0.088];
      const hand: V = [side * (raised ? 0.38 : 0.189), raised ? 1.453 + 0.048 * (i % 3) : 1.12, 0.246];
      b.finish = Finish.fleece;
      b.rod([side * 0.148, 1.117, 0], elbow, 0.086, 0.063, linen, 6);
      b.rod(elbow, hand, 0.069, 0.042, linen, 6);
      b.oval(...hand, 0.051, 0.071, 0.055, skin, 5, 3);
      if (raised && i === 2) {
        const [x, y, z] = hand;
        b.rod(hand, [x, y + 0.407, z], 0.014, 0.011, 0x6d3820, 4);
        b.tri([x, y + 0.396, z], [x, y + 0.2, z], [x + 0.32, y + 0.33, z - 0.045], 0xe91b14);
      }
      b.finish = Finish.plain;
    }
    return b;
  });
  function build(start: number) {
    const node = group(parent),
      b = new Brush(),
      trim = new Brush(),
      detail = new Brush();
    const r = seed(7303 + start * 333 + route.index * 912);
    l.rand = r;
    const point = (x: number, d: number, h = 0) => coursePoint(route, x, d, h);
    const ground = (x: number, d: number) => {
      const path = Math.abs(x);
      if (path > 5.69)
        return tint(grass, Math.sin(x * 5 + d * 0.27) * 0.074 + (r() - 0.5) * 0.18 - (path < 8 ? 0.19 : 0));
      // Wear follows each racing line. Dark ochre builds up along the verge.
      const track = Math.cos((x * TAU) / LANE + 0.13 * Math.sin(d * 0.48));
      const wear = 0.082 * track - 0.23 * Math.max(0, path - 4.5);
      return tint(dirt, wear + 0.089 * (r() - 0.5));
    };
    const widths = [
      -82, -43, -30, -18, -12, -8, -6.7, -5.68, -5.09, -4.38, -3.82, -3.04, -2.39, -1.73, -0.98, -0.29, 0.29,
      0.98, 1.73, 2.39, 3.04, 3.82, 4.38, 5.09, 5.68, 6.7, 8, 12, 18, 30, 43, 82,
    ];
    // Both neighbouring chunks must generate exactly the same bank profile.
    const row = (d: number) => {
      const displacement = seed(1307 + d * 9039);
      return widths.map((x) => {
        const off = (displacement() - 0.5) * (Math.abs(x) > 6 ? 1.12 : 0.23);
        return { p: point(x + off, d), c: ground(x, d) };
      });
    };
    const onDeck = (d: number) => route.bridges.some(([a, z]) => d + 1 >= a && d + 1 < z);
    let line = row(start);
    // Keep ambient shade underneath canopies beyond the moving shadow map.
    // Tint grass vertices once when the chunk is built, with no extra draw.
    const shade: { x: number; z: number; radius: number }[] = [];
    const groundStrips: [typeof line, typeof line][] = [];
    for (let d = start; d < start + chunkSize; d += 2) {
      const next = row(d + 2);
      const boards = onDeck(d);
      if (boards) {
        // Continue the turf down to the river, including the return face
        // underneath the planks. Keep the rocks out of the running lanes.
        for (const side of [-1, 1]) {
          if (onDeck(d + side * 2)) continue;
          const bank = side > 0 ? next : line;
          const shore = bank.map(({ p: [x, , z] }): V => [x, -4.05, z + side * (2 + r() * 3)]);
          for (let i = 1; i < bank.length; i++) {
            const color = tint(0x6d6954, r() * 0.22);
            b.quad(bank[i - 1].p, bank[i].p, shore[i], shore[i - 1], color, color, 0x494444, 0x514d4a);
          }
          for (let i = 0; i < 42; i++) {
            const [x, y, z] = point((i % 2 ? -1 : 1) * (8.2 + r() * 29), d + 1 + side);
            rock(b, x, -3.97, z + side * r() * 3, 1.2 + r() * 2, (y + 4) * (0.45 + r() * 0.67), 2.6, l, 1);
          }
        }
      }
      if (!boards) groundStrips.push([line, next]);
      else
        for (let j = 1; j < line.length; j++) {
          const [a, c] = line.slice(j - 1),
            [u, v] = next.slice(j - 1);
          const water = (p: V): V => [p[0], -3.9, p[2]];
          b.quad(water(a.p), water(c.p), water(v.p), water(u.p), 0x337786, 0x408ea1, 0x56a5af, 0x337786);
        }
      line = next;
      if (boards) {
        for (let j = 0; j < 5; j++) {
          const k = d + j * 0.4;
          b.quad(
            point(-6.71, k),
            point(6.71, k),
            point(6.71, k + 0.398),
            point(-6.71, k + 0.398),
            tint(0x995e3a, r() * 0.24),
          );
        }
      } else {
        for (let j = 0; j < 25; j++) {
          const x = (r() - 0.5) * 11.3,
            [a, y, z] = point(x, d + 2 * r(), 0.024);
          const size = 0.023 + r() ** 2 * 0.161;
          b.tri(
            [a - size, y, z],
            [a + 0.7 * size, y, z + size * 0.5],
            [a + size, y, z - size],
            tint(dirt, r() * 0.52 - 0.28),
          );
        }
      }
      for (const side of [-1, 1]) {
        if (boards || Math.sin(d * 0.117 + side) > -0.4 || d < 6) {
          const col = boards ? 0x572c21 : 0x75402a;
          const x = side * 6.14;
          b.rod(point(x, d, -0.15), point(x, d, 1.22), 0.106, 0.094, col, 6, 0xe9aa5e);
          for (const h of [0.4, 0.97])
            b.rod(point(x, d, h), point(x, d + 2, h), 0.071, 0.071, tint(col, 0.105), 5);
        }
        if (d % 18 === 0) {
          const x = side * 5.96;
          const [a, y, z] = point(x, d);
          b.rod([a, y, z], [a, y + 3.45, z], 0.053, 0.044, 0x4f3026);
          b.oval(a, y + 3.48, z, 0.093, 0.133, 0.093, 0xffc342);
          const banner = (u: number, v: number): V => [
            a + side * u,
            y + 3.29 - v - 0.12 * u + 0.08 * Math.sin(5 * u),
            z - 0.27 * u + 0.18 * Math.sin(4 * u),
          ];
          b.finish = Finish.needles;
          for (let j = 0; j < 8; j++) {
            const u = j * 0.192;
            b.quad(
              banner(u, 0),
              banner(u + 0.192, 0),
              banner(u + 0.192, 0.845),
              banner(u, 0.845),
              j % 2 ? 0xc01819 : 0xd52522,
            );
            for (const h of [0.03, 0.82]) b.rod(banner(u, h), banner(u + 0.192, h), 0.023, 0.023, 0xffba34);
          }
          b.line([banner(0.73, 0.146), banner(0.73, 0.704)], 0.052, 0xffedb9);
          b.line([banner(0.45, 0.37), banner(1.04, 0.37)], 0.052, 0xffedb9);
          b.finish = Finish.plain;
        }
        if (route.index === 2 && d % 8 === 0) {
          const [x, y, z] = point(5.81 * side, d);
          b.rod([x, y, z], [x, y + 1.58, z], 0.054, 0.093, 0x4a3026);
          b.rod([x, y + 1.32, z], [x, y + 1.55, z], 0.115, 0.174, 0x302536);
          detail.rod([x, y + 1.53, z], [x + 0.074, y + 2.14, z], 0.147, 0.007, 0xffba47);
          detail.oval(x, y + 1.68, z, 0.12, 0.24, 0.12, 0xfff5a4);
        }
        if (boards) continue;
        const cottage = Math.abs(d + side * 10 - Math.round((d + side * 10) / 58) * 58);
        if (
          (d >= 4 && d <= 10) ||
          (d < route.length + 9 && d > route.length - 16) ||
          Math.abs((d + side * 10) % 58) < 3
        ) {
          for (let v = 0; v < 2; v++) {
            const [x, y, z] = point(side * (6.74 + r() * 0.36), d + 0.8 * v, -0.11);
            trim.stamp(crowd[Math.floor(r() * crowd.length)], x, y, z, -side * 1.7, 0.91 + r() * 0.25);
          }
        }
        if (cottage === 0) {
          const [x, y, z] = point(11.87 * side, d, -0.59);
          shade.push({ x, z, radius: 4.8 });
          b.stamp(homestead, x, y, z, -side * 1.148, 1.37);
        }
        for (let j = 0; j < 2; j++) {
          const x = side * (j ? 18 + r() * 16 : 7.7 + r() * 6),
            m = d + r() * 2;
          const [a, y, z] = point(x, m, -0.22);
          if (!j && cottage < 6) continue;
          if (j || (r() > 0.78 && Math.abs(d) > 3)) {
            const h = (j ? 5 : 3.4) + r() * (j ? 10 : 4.8);
            shade.push({ x: a, z, radius: 1.82 + h * 0.44 });
            if (r() > 0.19 || j) pine(b, a, y, z, h, l, j ? 1 : 0, !j);
            else beech(b, a, y, z, h, l, false, 1);
          } else if (r() < 0.39) {
            rock(b, a, y, z, 0.46 + r(), 0.61 + r(), 0.71 + r(), l, 1);
          }
        }
        if (r() < 0.63) {
          const [a, y, z] = point(side * (8 + r() * 11), d + r() * 2, -0.13);
          for (let k = 0; k < 4; k++)
            b.oval(
              a + r() * 1.53,
              y + 0.19 * r(),
              z + r() - 0.5,
              0.41 + r() * 0.51,
              0.28 + r() * 0.63,
              0.67,
              tint(0x476533, r() * 0.32),
              6,
              4,
              0.2,
              r,
            );
        }
        for (let j = 0; j < 23; j++) {
          const [x, y, z] = point(side * (5.57 + r() ** 2 * 4.8), d + r() * 2, -0.07);
          if (j < 2) flower(trim, x, y, z, 0.91, l, false);
          else blades(trim, x, y, z, 0.17 + r() * 0.38, l, tint(grass, 0.33 * r() - 0.24), 4);
        }
      }
    }
    if (route.length >= start && route.length < start + chunkSize) {
      const d = route.length;
      for (const s of pair)
        b.rod(point(s * 5.87, d), point(s * 5.87, d, 5.84), 0.19, 0.13, 0x59261d, 10, 0xffc447);
      for (let j = -12; j < 12; j++)
        for (let i = 0; i < 2; i++) {
          b.box(
            ...point(j * 0.49 + 0.245, d, 4.24 + i * 0.49),
            0.493,
            0.5,
            0.09,
            (i + j) % 2 ? 0xffeed1 : 0x88232b,
          );
          b.box(
            ...point(j * 0.49 + 0.245, d + i * 0.49, 0.02),
            0.493,
            0.03,
            0.5,
            (i + j) % 2 ? 0xffeed1 : 0x292332,
          );
        }
    }
    for (const row of new Set(groundStrips.flat())) {
      for (const vert of row) {
        const [x, , z] = vert.p;
        const edge = Math.min(1, (-z - start) / 3, (start + chunkSize + z) / 3);
        if (Math.abs(x - route.bend(-z)) < 6.5 || edge <= 0) continue;
        let weight = 0;
        for (const patch of shade) {
          const d2 = (x - patch.x) ** 2 + (z - patch.z) ** 2;
          weight = Math.max(weight, 1 - d2 / (patch.radius * patch.radius));
        }
        vert.c = tint(vert.c, -0.4 * weight * edge);
      }
    }
    for (const [line, next] of groundStrips)
      for (let j = 1; j < line.length; j++) {
        const a = line[j - 1],
          c = line[j],
          u = next[j - 1],
          v = next[j];
        b.quad(a.p, c.p, v.p, u.p, a.c, c.c, v.c, u.c);
      }
    const main = b.mesh(node, mat);
    prepare(main);
    main.renderOrder = 1;
    prepare(trim.mesh(node, mat));
    if (detail.triangles) prepare(detail.mesh(node, firelight));
    chunks.set(start, node);
  }
  const pair = [-1, 1],
    firelight = new MeshBasicMaterial({ vertexColors: true, side: DoubleSide });
  const shoe = new Brush();
  for (let i = 0; i < 15; i++) {
    const at = (i: number): V => [
      0.31 * Math.sin((i / 15) * 4.58 - 2.29),
      -0.346 * Math.cos((i / 15) * 4.58 - 2.29),
      0,
    ];
    shoe.rod(at(i), at(i + 1), 0.071, 0.071, 0xffc72d, 8);
    if (i % 2) shoe.oval(...at(i), 0.041, 0.039, 0.079, 0xfff7ad, 6, 4);
  }
  const shoes = route.shoes.map(({ at, lane }) => {
    const m = shoe.mesh(parent, firelight, ...coursePoint(route, LANE * lane, at, 1.16));
    prepare(m, false);
    return m;
  });
  return (d: number, t: number, passed: number) => {
    const center = Math.floor(d / chunkSize) * chunkSize;
    for (let k = center - 32; k <= center + 128; k += chunkSize) if (!chunks.has(k)) build(k);
    // Keep the geometry budget independent of course length. A restart
    // rebuilds the same pieces from their distance-based seeds.
    for (const [k, node] of chunks)
      if (k < center - 32 || k > center + 128) {
        node.removeFromParent();
        disposeTree(node);
        chunks.delete(k);
      }
    // Each chunk spans both valley walls. Its bounding sphere otherwise
    // intersects the shadow frustum long after the road leaves the light.
    for (const [k, node] of chunks) {
      node.visible = k + chunkSize > d - 20 && k < d + (route.index === 2 ? 94 : 134);
      const [main, trim] = node.children;
      main.castShadow = k < d + 25 && k + chunkSize > d - 20;
      trim.visible = k < d + 55 && k + chunkSize > d - 10;
      trim.castShadow = k < d + 21 && k + chunkSize > d - 13;
    }
    lights.forEach((sprite, i) => {
      const row = 8 * (Math.floor(d / 8) + Math.floor(i / 2));
      sprite.position.set(...coursePoint(route, i % 2 ? 5.81 : -5.81, row, 1.78));
      sprite.scale.setScalar(2.1 + 0.177 * Math.sin(t * 17 + row + i));
    });
    shoes.forEach((m, i) => {
      const delta = route.shoes[i].at - d;
      m.visible = i >= passed && delta < 105 && delta > -1;
      m.rotation.y = 0.65 * Math.sin(t * 2.9 + i);
      m.rotation.z = 0.11 * Math.cos(t * 3 + i);
      m.position.y = route.rise(route.shoes[i].at) + 1.18 + 0.11 * Math.sin(t * 4 + i);
    });
  };
}
