import { CanvasTexture, ClampToEdgeWrapping } from 'three';
import { random, clamp } from './carve.ts';

// Three cutout masks are painted once. Needle clusters, individual leaves and
// bowed stems are then arranged along the actual branches in three dimensions.
export function foliage() {
  const r = random(16751);
  const page = document.createElement('canvas');
  page.width = 1024;
  page.height = 1024;
  const c = page.getContext('2d')!;
  c.lineCap = 'round';
  const tint = (v: number) => 'rgb(' + Math.round(clamp(v) * 255) + ' 0 0)';
  const stem = (x: number, y: number, w: number, h: number, s: number, v: number) => {
    c.strokeStyle = tint(v);
    c.lineWidth = s;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(w, h);
    c.stroke();
  };
  stem(256, 2, 251, 482, 8.3, 0.28);
  for (let i = 0; i < 22; i++) {
    const start = 18 + i * 20.88;
    for (const side of [-1, 1]) {
      const len = Math.min(479 - start, (1 - start / 608) * 292 * (0.67 + 0.37 * r()));
      const dx = side * len * (0.57 + r() * 0.23),
        dy = len * (0.41 + r() * 0.24);
      stem(256, start, 256 + dx, start + dy, 5.94 - i * 0.19, 0.34);
      for (let j = 0; j < 9; j++) {
        const f = 0.112 + j * 0.105,
          x = 256 + dx * f,
          y = start + dy * f;
        const l = 0.37 * len * (1 - f * 0.54);
        for (const direction of [-1, 1]) {
          const a = Math.atan2(dy, dx) + (0.46 + 0.4 * r()) * direction;
          const ex = x + l * Math.cos(a),
            ey = y + l * Math.sin(a);
          stem(x, y, ex, ey, 3.94 - i * 0.13, 0.41 + 0.21 * f);
          const shade = 0.341 + r() * 0.31;
          for (let k = 0; k < 13; k++) {
            const sx = x + ((ex - x) * k) / 13,
              sy = y + ((ey - y) * k) / 13,
              l2 = 9 + r() * 18;
            const angle = a + (0.26 + r() * 0.739) * (k % 2 ? 1 : -1);
            stem(
              sx,
              sy,
              sx + Math.cos(angle) * l2,
              sy + Math.sin(angle) * l2,
              2.57 + r() * 2.85,
              shade + r() * 0.27,
            );
          }
        }
      }
    }
  }
  c.save();
  c.translate(512, 0);
  const leaf = (x: number, y: number, t: number, l: number, b: number, v: number) => {
    c.save();
    c.translate(x, y);
    c.rotate(t);
    c.fillStyle = tint(v);
    c.beginPath();
    c.moveTo(0, 0);
    c.bezierCurveTo(l * 0.44, -b, l * 0.82, -b * 0.33, l, 0);
    c.bezierCurveTo(l * 0.52, b * 0.51, l * 0.36, b * 0.76, 0, 0);
    c.fill();
    stem(0, 0, l * 0.82, 0, 1.87, v * 0.64);
    c.restore();
  };
  for (let j = 0; j < 14; j++) {
    const a = Math.PI * 0.19 + r() * Math.PI * 0.62,
      h = 226 + r() * 147;
    const x = 256 + h * Math.cos(a) * 0.74,
      y = 24 + h * Math.sin(a) * 1.08;
    stem(256, 0, x, y, 2.85, 0.31);
    for (let i = 0; i < 12; i++) {
      const f = 0.35 + (0.67 * i) / 12,
        l = 32 + r() * 48;
      const sx = 256 + f * (x - 256),
        sy = y * f;
      leaf(
        sx,
        sy,
        a + (i % 2 ? -1 : 1) * (0.34 + r() * 0.91),
        l,
        l * (0.45 + r() * 0.29),
        0.39 + r() * 0.36 + f * 0.17,
      );
    }
  }
  c.restore();
  for (const j of [0, 1]) {
    c.save();
    c.translate(j * 512, 512);
    for (let i = 0; i < 65; i++) {
      const x = 256 + (r() - 0.5) * 218;
      const wind = (x - 256) * 1.18 + (r() - 0.5) * 154;
      const h = (0.28 + r() * 0.69) * (477 - 0.91 * Math.abs(wind));
      const b = 5.3 + r() * 12.1,
        shade = 0.38 + r() * 0.56;
      c.fillStyle = tint(shade);
      c.beginPath();
      c.moveTo(x - b, 0);
      c.quadraticCurveTo(x + wind * 0.18 - b * 0.5, h * 0.67, x + wind, h);
      c.quadraticCurveTo(x + wind * 0.21 + b * 0.5, h * 0.67, x + b, 0);
      c.fill();
      if (j && i % 4 === 2)
        for (let k = 0; k < 6; k++)
          leaf(
            x + wind * (1 - k * 0.089),
            h - k * 7.34,
            Math.atan2(h, wind) + (k % 2 ? 1 : -1) * 0.37,
            21.66,
            11.9,
            0.961,
          );
    }
    c.restore();
  }
  const data = new CanvasTexture(page);
  data.flipY = false;
  data.anisotropy = 2;
  data.wrapS = data.wrapT = ClampToEdgeWrapping;
  return data;
}

export const masks = /*glsl*/ `
vec2 branchUV(float id,vec2 p){
 vec2 page=id<24.?vec2(0.,0.):id<26.?vec2(1.,0.):vec2(id==27.?1.:0.,1.);
 return (.496*p)+.002+.5*page;
}
`;
export const shadowVertex = /*glsl*/ `
attribute vec4 paint;
varying vec3 card;
void main(){
 card=vec3(paint.xy,floor(255.*paint.w+.5));
 vec4 p=vec4(position,1.);
 #ifdef USE_INSTANCING
   p=instanceMatrix*p;
 #endif
 gl_Position=projectionMatrix*modelViewMatrix*p;
}`;
export const shadowFragment = /*glsl*/ `
uniform sampler2D foliage;
varying vec3 card;
${masks}
void main(){
 if(card.z>21.5&&card.z<28.5&&texture2D(foliage,branchUV(floor(card.z+.5),card.xy)).a<.366)discard;
 gl_FragColor=vec4(1.);
}`;
