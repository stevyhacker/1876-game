import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping } from 'three';
import { Finish, clamp, mix, seed, smooth } from './geometry.ts';

// Tileable relief painted once when the renderer starts. R carries the broad
// colour variation, GB the two slopes, A the broken ends of short brush marks.
// Mipmaps soften the strokes as they recede, especially in the farm overview.
export function reliefTexture() {
  const n = 256,
    mask = n - 1,
    at = (x: number, y: number) => (x & mask) + (y & mask) * n;
  const r = seed(187609),
    height = new Float32Array(n * n),
    marks = new Float32Array(n * n);
  for (let cells = 4; cells <= n; cells *= 2) {
    const grid = Float32Array.from({ length: cells * cells }, () => r() - 0.5);
    const pitch = n / cells,
      gain = 0.6 * (4 / cells) ** 0.41;
    for (let y = 0; y < n; y++) {
      const iy = Math.floor(y / pitch),
        a = iy * cells,
        b = ((iy + 1) % cells) * cells,
        v = smooth(y / pitch - iy);
      for (let x = 0; x < n; x++) {
        const i = Math.floor(x / pitch),
          j = (i + 1) % cells,
          u = smooth(x / pitch - i);
        height[at(x, y)] += gain * mix(mix(grid[a + i], grid[a + j], u), mix(grid[b + i], grid[b + j], u), v);
      }
    }
  }
  for (let i = 0; i < 3650; i++) {
    const x = r() * n,
      y = r() * n,
      length = 1 + r() ** 2 * 7,
      slope = height[at(x, y)] * 2 + (r() - 0.62) * 1.5,
      dye = r() - 0.5;
    for (let j = -Math.floor(length); j <= length; j++) {
      const strength = dye * (1 - (j / length) ** 2),
        py = y + j * slope,
        f = py - Math.floor(py);
      marks[at(x + j, Math.floor(py))] += strength * (1 - f);
      marks[at(x + j, Math.floor(py) + 1)] += strength * f;
    }
  }
  const data = new Uint8Array(n * n * 4);
  const value = (x: number, y: number) => height[at(x, y)] + 0.19 * marks[at(x, y)];
  const pack = (v: number) => Math.round(255 * clamp(0.5 + v));
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = at(x, y);
      data[4 * i] = pack(height[i]);
      data[4 * i + 1] = pack((value(x - 1, y) - value(x + 1, y)) * 2.2);
      data[4 * i + 2] = pack((value(x, y - 1) - value(x, y + 1)) * 2.2);
      data[4 * i + 3] = pack(marks[i]);
    }
  const map = new DataTexture(data, n, n);
  map.wrapS = map.wrapT = RepeatWrapping;
  map.minFilter = LinearMipmapLinearFilter;
  map.magFilter = LinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return map;
}

// Local colour around the feet of large objects. Bake shade, packed soil,
// firelight and lamplight in world space. Only rebuild after an estate edit.
// Each plot reads the same field as the character, water and ground below it.
const fieldSize = 176;
export class GroundWash {
  private size = 768;
  private pixels = new Uint8Array(this.size * this.size * 4);
  private valley = this.pixels.slice();
  map = new DataTexture(this.pixels, this.size, this.size);
  constructor() {
    this.map.magFilter = this.map.minFilter = LinearFilter;
  }
  clear() {
    this.pixels.fill(0);
  }
  saveValley() {
    this.valley.set(this.pixels);
    this.map.needsUpdate = true;
  }
  resetPlots() {
    this.pixels.set(this.valley);
  }
  // Software terrain is shaded per face. Read the same baked contact map
  // as WebGL without allocating a colour for each visible triangle.
  shadeAt(x: number, z: number) {
    const n = this.size;
    const u = Math.floor(n * (x / fieldSize + 0.5));
    const v = Math.floor(n * (z / fieldSize + 0.5));
    if (u < 0 || v < 0 || u >= n || v >= n) return 0;
    return this.pixels[(v * n + u) * 4] / 255;
  }
  pool(x: number, z: number, rx: number, rz: number, shade: number, wear = 0, fire = 0, light = 0) {
    const n = this.size,
      s = n / fieldSize;
    const u = x * s + n * 0.5 - 0.5,
      v = z * s + n * 0.5 - 0.5;
    const w = rx * s,
      h = rz * s;
    for (let j = Math.max(0, Math.ceil(v - h)); j <= Math.min(n - 1, v + h); j++) {
      const q = ((j - v) / h) ** 2;
      for (let i = Math.max(0, Math.ceil(u - w)); i <= Math.min(n - 1, u + w); i++) {
        const d = ((i - u) / w) ** 2 + q;
        if (d >= 1) continue;
        const t = 255 * (1 - d) ** 2,
          a = 4 * (j * n + i);
        this.pixels[a] = Math.max(this.pixels[a], t * shade);
        this.pixels[a + 1] = Math.max(this.pixels[a + 1], t * wear);
        this.pixels[a + 2] = Math.max(this.pixels[a + 2], t * fire);
        this.pixels[a + 3] = Math.max(this.pixels[a + 3], t * light);
      }
    }
  }
}
export const groundTint = `
uniform sampler2D wash;
vec4 groundWash(vec2 p){
  return texture2D(wash,p/${fieldSize}.+.5);
}
`;

// Texture coordinates stay on the object as the camera and characters move.
// Large pieces of timber are tagged by their long axis for continuous grain.
export const finishes = `
uniform sampler2D relief;
varying float surface;
varying vec3 objectPoint;
vec4 paint(vec2 uv){ return texture2D(relief,uv); }
bool isSurface(float f){return abs(surface-f)<.25;}
vec3 materialPaint(vec3 base, inout vec3 normal, out float roughness, out float metal, out float glow) {
  roughness=.78; metal=0.; glow=0.;
  vec3 p=objectPoint;
  vec3 a=abs(normal);
  vec2 uv=a.y>max(a.x,a.z) ? p.xz : (a.z>a.x ? p.xy : p.zy);
  float strength=.135;
  float contrast=.25;
  #ifdef ACTOR
    uv=vec2(p.x+p.z*.67,p.y-p.z*.47)*3.6;
    strength=.068;
    contrast=.091;
    roughness=.68;
    if(isSurface(${Finish.fleece}.)){
      strength=.19; contrast=.18; roughness=.96;
    }
  #endif
  #if defined(STONE) || defined(WOODLAND)
    if (surface>${Finish.plank - 0.5} && surface<${Finish.crossbeam + 0.5}) {
      bool post=isSurface(${Finish.post}.);
      bool crossbeam=isSurface(${Finish.crossbeam}.);
      float u=post?p.y:(crossbeam?p.z:p.x);
      float v=post?p.x+p.z:p.y+(crossbeam?p.x:p.z);
      vec4 burl=paint(vec2(u*.22,v*.51));
      float grainV=v*1.87+burl.r*.097;
      uv=vec2(u*.19,grainV);
      vec4 streak=paint(uv);
      float line=sin(grainV*65.+streak.r*4.+burl.r*3.);
      float filterWidth=1.-smoothstep(.007,.054,fwidth(grainV));
      base*=.93+.18*burl.r-filterWidth*.16*smoothstep(.55,1.,line);
      roughness=.61+.18*burl.r;
      contrast=.43; strength=.21;
    } else if(isSurface(${Finish.limestone}.)){
      uv*=.86; roughness=.91; contrast=.46; strength=.38;
      float seam=abs(paint(uv*.47).r-.52);
      base*=.96+.10*smoothstep(.003,.03,seam);
    } else if(isSurface(${Finish.tile}.)){
      uv=vec2(p.y*.93,p.z*.86+p.x*.1);
      roughness=.66; contrast=.32; strength=.19;
    } else if(isSurface(${Finish.iron}.)){
      metal=.68; roughness=.35; contrast=.45; strength=.18;
    } else if(isSurface(${Finish.lamp}.)){
      glow=1.;roughness=.26;
    } else if(isSurface(${Finish.embers}.)){
      glow=.78+.21*sin(11.*elapsed+p.x*10.+p.z*7.+sin(elapsed*4.3));
    } else if(isSurface(${Finish.needles}.)){
      uv=vec2(p.x+p.z*.79,p.y+p.z*.18)*.53;
      strength=.31;contrast=.52;roughness=.94;
      base*=.90+.19*smoothstep(-.5,.75,normal.y);
    } else if(isSurface(${Finish.karst}.)){
      uv=vec2(p.x+.57*p.z,p.y-.49*p.z)*.64;
      vec4 lichen=paint(uv);
      float ledge=smoothstep(.15,.89,normal.y);
      float seam=fract(p.y*3.6+p.x*.54+p.z*.42+lichen.r*.37);
      float ice=smoothstep(.69,.87,base.b);
      base*=.9+.139*smoothstep(.01,.18,seam);
      base=mix(base,base*vec3(.59,.87,.47),smoothstep(.54,.74,lichen.r)*ledge*(1.-ice));
      strength=.43;contrast=.51;roughness=.91;
    }
  #endif
  #ifdef EARTH
    uv=p.xz*.34;
    contrast=.31;strength=.162;roughness=.96;
  #endif
  #ifdef LEAF
    uv=p.xz*.93+p.y*.47;
    strength=.18;contrast=.29;
  #endif
  #ifdef MOUNTAIN
    uv=(p.xz+vec2(.43,-.37)*p.y)*.058;
    strength=.48;contrast=.5;
  #endif
  vec4 brush=paint(uv)-.5;
  float cut=brush.r+brush.a*.86;
  base*=1.+contrast*cut;
  roughness=clamp(roughness+.12*cut,.2,1.);
  // Perturb only the tangent plane. Keeping the derivatives in the local
  // surface frame prevents lighting from jumping at grazing angles.
  vec3 ridge=vec3(brush.g,brush.b*.45,brush.b);
  if(a.y<.61)ridge=vec3(brush.g,brush.b,brush.g*.83);
  normal=normalize(normal+strength*(ridge-normal*dot(normal,ridge)));
  return base;
}

// Cook-Torrance reflection with a GGX distribution and Schlick Fresnel.
// Pigments are display colours. Square them for the linear-light calculation.
vec3 sunlight(vec3 dye,vec3 n,vec3 eye,float rough,float metal,float lit) {
  vec3 halfWay=normalize(lightDir+eye);
  float nl=max(0.,dot(n,lightDir));
  float nv=max(.03,dot(n,eye));
  float nh=max(0.,dot(n,halfWay));
  float vh=max(.0,dot(eye,halfWay));
  float alpha=rough*rough;
  float a2=alpha*alpha;
  float denom=1.+nh*nh*(a2-1.);
  float D=a2/(3.14159265*denom*denom);
  float k=(rough+1.)*(rough+1.)*.125;
  float visibility=.25/(mix(nv,1.,k)*mix(nl,1.,k));
  vec3 albedo=dye*dye;
  vec3 f0=mix(vec3(.035),albedo,metal);
  vec3 fresnel=mix(f0,vec3(1.),pow(max(0.,1.-vh),5.));
  vec3 spec=D*visibility*fresnel*3.14159265;
  float sky=clamp(.5+.5*n.y,0.,1.);
  vec3 indirect=mix(vec3(.205,.135,.115),vec3(.35,.47,.625),sky);
  vec3 key=mix(vec3(1.31,1.075,.76),vec3(.78,.84,.99),cloud);
  float light=lit*(1.-cloud*.68);
  vec3 diffuse=albedo*(1.-.76*metal);
  vec3 color=diffuse*(indirect+key*light*nl)+key*light*min(spec,vec3(1.1))*nl;
  color+=mix(vec3(.007,.003,.002),vec3(.004,.013,.026),sky)*(1.-nl*light);
  vec3 reflected=reflect(-eye,n);
  color+=f0*(.05+.72*metal)*(.6+.4*reflected.y)*vec3(1.,1.08,1.26);
  float rim=pow(1.-min(nv,1.),2.45);
  color+=rim*(.025+light*smoothstep(-.23,.8,dot(n,sunDir))*.38)*vec3(1.,.79,.437);
  #ifdef ACTOR
    color+=albedo*vec3(.157,.095,.07)+rim*vec3(.043,.091,.14);
  #endif
  // A soft shoulder keeps the cream wool, foam and snow from clipping.
  color=max(color,vec3(.0001));
  vec3 high=max(color-.69,vec3(0.));
  return sqrt(min(color,vec3(.69))+.34*high/(high+.34));
}
`;

// Integrate sun visibility through the last few metres of air in front of
// the visible surface. The samples march toward the eye in light space,
// so trees and rooflines interrupt the shafts as the camera moves.
// Use the same quarter-resolution pass for the luminous glass and fire.
export const atmosphere = `
varying vec2 tex;
uniform mat4 orientation,unproject,lightSpace;
uniform highp sampler2DShadow shadowMap3D;
uniform sampler2D relief,sceneColor,sceneDepth;
uniform vec2 stepPixel;
uniform float elapsed,cloud,dusk;
uniform vec3 lightDir;
void main() {
  vec4 clip=vec4(tex*2.-1.,texture2D(sceneDepth,tex).r*2.-1.,1.);
  vec4 local=unproject*clip;
  vec3 ray=mat3(orientation)*(local.xyz/local.w);
  float d=length(ray);
  vec3 dir=ray/max(d,.001);
  vec3 end=cameraPosition+ray;
  float reach=min(d,11.);
  vec3 origin=(lightSpace*vec4(end,1.)).xyz*.5+.5;
  vec3 stride=(mat3(lightSpace)*dir)*(.5*reach);
  float shafts=0.;
  for(int j=0;j<12;j++) {
    float t=(float(j)+.5)/12.;
    vec3 uv=origin-stride*t;
    float bound=max(abs(uv.x-.5),abs(uv.y-.5));
    vec3 p=end-dir*t*reach;
    float low=1.-smoothstep(1.8,10.4,p.y);
    float lit=texture(shadowMap3D,uv);
    vec2 aperture=p.xz-lightDir.xz*(p.y/lightDir.y);
    float veil=texture2D(relief,aperture*vec2(.053,.027)+vec2(elapsed*.0034,0.)).r;
    shafts+=lit*low*smoothstep(.311,.728,veil)*(1.-smoothstep(.43,.50,bound));
  }
  shafts*=.08333333*(1.-.91*cloud)*(1.-dusk)*smoothstep(.6,7.,d);
  float glow=0.;
  for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++) {
    vec2 q=tex+vec2(float(x),float(y))*stepPixel*1.49;
    glow+=1.-texture2D(sceneColor,q).a;
  }
  gl_FragColor=vec4(glow/9.,shafts,0.,1.);
}
`;
