import {
  WebGLRenderer,
  WebGLRenderTarget,
  DepthTexture,
  Mesh,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  Matrix4,
  PlaneGeometry,
  OrthographicCamera,
  PerspectiveCamera,
  NearestFilter,
  LinearFilter,
  DoubleSide,
  MeshBasicMaterial,
  DataTexture,
  RedFormat,
  RepeatWrapping,
  Object3D,
} from 'three';
import { Raster } from './raster.ts';
import { clamp, seed, disposeTree } from './geometry.ts';

const noise = `
uniform sampler2D paper;
float grain(vec2 p){return texture2D(paper,p/256.0).r;}
float noise(vec2 p){
 vec2 uv=floor(p),f=fract(p); f=f*f*(3.0-2.0*f);
 return mix(mix(grain(uv),grain(uv+vec2(1.,0.)),f.x),mix(grain(uv+vec2(0.,1.)),grain(uv+1.),f.x),f.y);
}
`;
const vertex = `
attribute vec3 pigment;
varying vec3 hue,world,softNormal;
#if defined(SMOKE) || defined(CONTACT)
 varying vec3 local;
#endif
varying vec4 sundial;
uniform mat4 lightSpace;
uniform float elapsed,breeze,planningRange;
void main() {
  vec4 p=vec4(position,1.);
  #if defined(SMOKE) || defined(CONTACT)
    local=position;
  #endif
  vec3 norm=normal;
  #ifdef USE_INSTANCING
    p=instanceMatrix*p;
    mat3 m=mat3(instanceMatrix);
    norm=m*(norm/max(vec3(.000001),vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]))));
  #endif
  // normalMatrix is inverse-transpose in view space. Return to world space so
  // tapered sleeves and legs stay round as the rig stretches between joints.
  vec3 wn=(vec4(normalMatrix*norm,0.)*viewMatrix).xyz;
  softNormal=wn*inversesqrt(max(1.e-10,dot(wn,wn)));
  p=modelMatrix*p;
  #ifdef WOODLAND
    // Looking across the board from low altitude can put a distant fir
    // between the camera and the farm. Only recede the near camera fringe.
    if(planningRange>1.){
      float toward=-(viewMatrix*p).z/planningRange;
      p.y-=18.*(1.-smoothstep(.15,.52,toward));
    }
  #endif
  #ifdef LEAF
    float factor=.021+.021*breeze;
    p.x+=factor*sin(p.x*3.4+elapsed*3.4+p.z*0.55)*sin(elapsed*1.14+p.z*0.8)*max(0.,min(1.,p.y*.62+.5));
    p.z+=factor*.47*sin(elapsed*1.29+p.x);
  #endif
  #ifdef STREAM
    p.y+=0.016*cos(p.z*3.5-elapsed*5.+p.x*2.8);
  #endif
  world=p.xyz;
  hue=pigment;
  sundial=lightSpace*p;
  gl_Position=projectionMatrix*viewMatrix*p;
}
`;
const pigment = `
varying vec3 hue,world,softNormal;
#if defined(SMOKE) || defined(CONTACT)
 varying vec3 local;
#endif
varying vec4 sundial;
uniform sampler2D shadowMap3D,movingMap;
uniform mat4 actorsSpace;
uniform vec3 lightDir,sunDir,haze;
uniform float shadowTexel,cloud,elapsed,fogFalloff,dusk;
${noise}
// Compare the four nearest depth values, then filter the visibility. Filtering
// raw depth in advance gives a hard staircase as the camera and animals move.
float softShade(sampler2D map3D,vec2 uv,float z,float pitch){
  vec2 pix=uv/pitch-.5;
  vec2 p=(floor(pix)+.5)*pitch;
  vec2 f=fract(pix);
  vec2 d=vec2(pitch,0.);
  vec4 lit=step(vec4(z),vec4(texture2D(map3D,p).x,texture2D(map3D,p+d.xy).x,
    texture2D(map3D,p+d.yx).x,texture2D(map3D,p+d.xx).x));
  return mix(mix(lit.x,lit.y,f.x),mix(lit.z,lit.w,f.x),f.y);
}
float occlusion(vec3 p,float bias){
  if(any(greaterThan(abs(p),vec3(.995)))) return 1.;
  p=p*.5+.5;
  float exposed=softShade(shadowMap3D,p.xy,p.z-bias,shadowTexel);
  return mix(1.,exposed,smoothstep(.0,.02,.5-max(abs(p.x-.5),abs(p.y-.5))));
}
void main(){
 vec3 v=world-cameraPosition;
 float dist=length(v);
 v/=max(.0001,dist);
 #ifdef CONTACT
   vec2 q=local.xz*vec2(2.39,1.81);
   float strength=1.-smoothstep(.016,1.,dot(q,q));
   gl_FragColor=vec4(.034,.048,.093,strength*.245);
   return;
 #endif
 #ifdef SMOKE
   float opacity=clamp(-dot(v,softNormal),0.,1.);
   float cloudlet=noise(world.xz*4.+world.y*3.3-vec2(elapsed*.67,0.));
   gl_FragColor=vec4(mix(vec3(.91,.905,.87),vec3(.56,.663,.845),dusk),opacity*opacity*(.265+.42*cloudlet));
   return;
 #endif
 vec3 plane=normalize(cross(dFdx(world),dFdy(world)));
 vec3 n=plane;
 if(dot(softNormal,softNormal)>.02){
   vec3 curve=normalize(softNormal);
   n=normalize(mix(dot(curve,v)>.12 ? -curve : curve,plane,.07));
 }
 float facing=dot(n,lightDir);
 float direct=max(0.,facing);
 float lit=occlusion(sundial.xyz,.00024+shadowTexel*(.245+.38*(1.-direct)));
 vec3 st=(actorsSpace*vec4(world,1.)).xyz*.5+.5;
 if(all(greaterThan(st,vec3(.0)))&&all(lessThan(st,vec3(1.)))){
    float castShade=softShade(movingMap,st.xy,st.z-.00027-.00033*(1.-direct),1./1024.);
    lit=min(lit,.18+.82*castShade);
 }
 vec2 uv=world.xz+world.y*vec2(.57,1.43);
 float fleck=noise(uv*1.3)*.45+noise(uv*7.7)*.25+grain(uv*64.)*.3-.5;
 // Broad warm key, reflected grass and soft blue skylight. Keep saturated
 // shadow colours on the far side of the forms instead of outlining the mesh.
 float sun=smoothstep(-.37,.93,facing);
 float warmth=lit*(1.-cloud*.56);
 float day=sun*warmth;
 float upper=clamp(.57+n.y*.49,.0,1.);
 vec3 shade=mix(vec3(.56,.43,.46),vec3(.60,.79,.95),upper);
 vec3 color=hue*mix(shade,vec3(1.115,1.054,.976),day);
 color+=mix(vec3(.083,.032,.018),vec3(.015,.058,.092),upper)*(1.-day);
 color+=hue*fleck*.052;
 float edge=clamp(1.+dot(v,n),0.,1.);
 float rim=edge*edge*max(0.,dot(n,sunDir)*.72+n.y*.28+.14);
 color+=vec3(1.,.766,.413)*rim*.52*(.17+.83*warmth);
 #ifdef ACTOR
   float shine=pow(max(dot(n,normalize(lightDir-v)),0.),22.);
   color+=vec3(1.,.84,.63)*shine*.126*warmth;
   color+=vec3(.51,.72,1.)*.096*edge*edge;
   color+=hue*vec3(.068,.017,.004)*(1.-sun);
 #endif
 #ifdef LEAF
   color+=vec3(.118,.136,.025)*max(0.,dot(v,lightDir))*(.4+.6*upper);
   // Preserve big, bright flowers. Let the thin distant blades recede into
   // the grass instead of turning into high-contrast subpixel noise.
   float distanceFade=smoothstep(6.,25.,dist);
   if(hue.g>hue.r && hue.g>hue.b)color=mix(color,hue*.85+vec3(.054,.135,.033),distanceFade*.78);
 #endif
 #ifdef EARTH
   color+=hue*.076*(noise(world.xz*.72)+noise(world.xz*4.8)-1.);
   color+=vec3(.006,.033,.023)*max(n.y,.0);
   float passing=noise(world.xz*vec2(.064,.096)+vec2(elapsed*.018,0.));
   color*=.9+.15*smoothstep(.32,.62,passing);
 #endif
 #ifdef STREAM
   vec2 pos=vec2(world.x*.95,world.z*3.-elapsed*1.42);
   float w=noise(pos+sin(world.z*4.8+elapsed)*.2)+noise(pos*vec2(2.8,1.5)+elapsed*.58);
   float wave=smoothstep(1.44,1.65,w);
   color+=vec3(.45,.5,.4)*wave+vec3(.086,.128,.14)*pow(1.-abs(v.y),3.);
 #endif
 #ifdef MOUNTAIN
   color=mix(hue*vec3(.36,.49,.66)+vec3(.019,.082,.171),hue*vec3(1.06,1.03,.97),sun);
   color+=fleck*.085;
 #endif
 #ifdef FLAT
   color=hue;
 #endif
 float fog=1.-exp(-max(0.,dist-15.)*fogFalloff);
 fog*=.7+.3*smoothstep(-.08,.06,v.y);
 fog=clamp(fog+cloud*.095,.0,.89);
 #ifdef MOUNTAIN
   fog*=.74;
 #endif
 vec3 mist=mix(haze,vec3(1.,.816,.606),.42*pow(max(.0,dot(v,sunDir)),12.));
 color=mix(color,mist,fog);
 color=mix(color,color*vec3(.83,.91,1.02)+vec3(.022,.035,.055),cloud*.66);
 // Windows and the hearth retain their warm pigment through the evening.
 float glow=1.-smoothstep(.012,.036,length(hue-vec3(1.,.706,.208)));
 glow=max(glow,1.-smoothstep(.018,.05,length(hue-vec3(1.,.698,.094))));
 vec3 blueNight=color*vec3(.415,.536,.76)+vec3(.014,.027,.089);
 color=mix(color,blueNight,dusk);
 color+=vec3(.62,.335,.064)*dusk*glow;
 gl_FragColor=vec4(color,1.);
}
`;
const full = `
varying vec2 tex;
void main(){
 tex=uv;
 gl_Position=vec4(position.xy,1.,1.);
}
`;
const sky = `
varying vec2 tex;
uniform vec3 sunDir,haze;
uniform float solarRadius,cloud,elapsed,cover,dusk;
uniform mat4 unproject,orientation;
${noise}
void main(){
  vec3 v=normalize(mat3(orientation)*(unproject*vec4(tex*2.-1.,1.,1.)).xyz);
  vec2 p=v.xz/max(.035,v.y+.18);
  p+=elapsed*vec2(.005,.001);
  float horizontal=noise(p*vec2(1.15,2.)+.21*noise(p*3.))*.5+noise(p*vec2(2.7,4.1))*.26+noise(p*vec2(5.,8.))*.14+noise(p*16.)*.1;
  float streak=noise(vec2(atan(v.x,-v.z)*2.04+elapsed*.007,v.y*59.+.055*noise(p*1.7)));
  float y=clamp(v.y+.012*(streak-.5),0.,1.);
  float d=length(v-sunDir);
  float light=pow(max(0.,1.-d*.88),3.);
  vec3 horizon=mix(haze,vec3(1.,.796,.548),smoothstep(-.08,.17,y)*(.36+.64*light));
  vec3 c=mix(horizon,vec3(.277,.755,.947),smoothstep(.018,.39,y));
  c=mix(c,vec3(.125,.401,.785),smoothstep(.29,.88,y));
  float cloudbank=smoothstep(.471,.568,horizontal+streak*.028)*smoothstep(.035,.173,y);
  vec3 cotton=mix(vec3(.683,.807,.943),vec3(1.,.964,.871),smoothstep(.475,.67,horizontal+.074*streak));
  c=mix(c,cotton,cloudbank*.927);
  c+=vec3(.037,.028,.022)*(streak-.46);
  c+=vec3(.416,.182,.069)*light+vec3(.346,.196,.134)*exp(-d*13.);
  c=mix(c,vec3(1.,.998,.912),1.-smoothstep(solarRadius-.0012,solarRadius+.0012,d));
  c=mix(c,mix(vec3(.86,.84,.736),vec3(.28,.384,.455),smoothstep(-.09,.61,y))+vec3(.31)*(horizontal-.4),cloud*.91);
  vec3 night=mix(vec3(.41,.465,.575),vec3(.032,.114,.224),smoothstep(.0,.62,y));
 float stars=step(.996,grain(floor(v.xz*253.+v.y*193.)))*smoothstep(.15,.49,y);
 night+=stars*.72+max(0.,horizontal-.42)*.155;
 night=mix(night,vec3(.913,.951,.96),1.-smoothstep(.043,.045,d));
  c=mix(c,vec3(1.,.755,.415),dusk*.52*(1.-smoothstep(.08,.143,d)));
 c=mix(c,night,dusk)+vec3(.083,-.089,-.13)*sin(3.14159*dusk);
 gl_FragColor=vec4(c,1.);
}
`;
// Resolve silhouettes along the local edge, keeping eyes, embroidery and grass
// sharp. Contact shading only affects the recessed side of nearby depth changes.
const finish = `
varying vec2 tex;
uniform sampler2D sceneColor,sceneDepth;
uniform vec2 stepPixel;
uniform float lineWidth,nearClip,farClip,cover;
uniform sampler2D paper;
float depth(vec2 p){
 float d=texture2D(sceneDepth,p).r;
 return nearClip*farClip/(farClip+d*(nearClip-farClip));
}
void main(){
  vec3 c=texture2D(sceneColor,tex).rgb;
  vec2 a=stepPixel*.67;
  vec3 nw=texture2D(sceneColor,tex-a).rgb, se=texture2D(sceneColor,tex+a).rgb;
  vec3 sw=texture2D(sceneColor,tex-a*vec2(1.,-1.)).rgb, ne=texture2D(sceneColor,tex+a*vec2(1.,-1.)).rgb;
  vec3 luminance=vec3(.27,.61,.12);
  vec4 l=vec4(dot(nw,luminance),dot(ne,luminance),dot(sw,luminance),dot(se,luminance));
  float hi=max(max(l.x,l.y),max(l.z,l.w)),lo=min(min(l.x,l.y),min(l.z,l.w));
  if(hi-lo>.054){
    vec2 tangent=vec2(l.z+l.w-l.x-l.y,l.x+l.z-l.y-l.w);
    vec2 axis=stepPixel*.48*tangent/(max(abs(tangent.x),abs(tangent.y))+.0075);
    vec3 aa=.5*(texture2D(sceneColor,tex+axis).rgb+texture2D(sceneColor,tex-axis).rgb);
    c=mix(c,mix(aa,(nw+ne+sw+se)*.25,.224),.88*smoothstep(.054,.26,hi-lo));
  }
  float z=depth(tex);
  vec2 d=stepPixel*lineWidth*1.92;
  vec4 around=vec4(depth(tex+vec2(0.,d.y)),depth(tex+vec2(d.x,0.)),depth(tex-vec2(0.,d.y)),depth(tex-vec2(d.x,0.)));
  vec4 diff=(z-around)/max(z,.4);
  vec4 nearby=smoothstep(vec4(.001),vec4(.018),diff)*(1.-smoothstep(vec4(.038),vec4(.16),diff));
  float contact=dot(nearby,vec4(.082))*(1.-smoothstep(17.,42.,z));
  c*=vec3(1.)-contact*vec3(1.,.88,.78);
  vec2 p=tex-.5;
  float vignette=dot(p,p);
  float n=texture2D(paper,gl_FragCoord.xy/256.).r-.5;
  c=(c-.33)*1.04+.336;
  c=c*(1.-.381*vignette*vignette)+n*.009;
  gl_FragColor=vec4(c,1.);
}
`;

export type Medium =
  'stone' | 'earth' | 'mountain' | 'stream' | 'leaf' | 'flat' | 'actor' | 'contact' | 'smoke' | 'woodland';
const media: Medium[] = [
  'stone',
  'earth',
  'mountain',
  'stream',
  'leaf',
  'flat',
  'actor',
  'contact',
  'smoke',
  'woodland',
];
function target(side: number) {
  const rt = new WebGLRenderTarget(side, side, { magFilter: LinearFilter, minFilter: LinearFilter });
  rt.depthTexture = new DepthTexture(side, side);
  return rt;
}
function paperTexture() {
  const r = seed(1876),
    a = Uint8Array.from({ length: 256 * 256 }, () => Math.floor(r() * 256));
  const t = new DataTexture(a, 256, 256, RedFormat);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.minFilter = t.magFilter = NearestFilter;
  t.needsUpdate = true;
  return t;
}
const graph = (frag: string, uniforms: ShaderMaterial['uniforms']) => {
  const material = new ShaderMaterial({
    uniforms,
    vertexShader: full,
    fragmentShader: frag,
    depthTest: false,
    depthWrite: false,
  });
  const quad = new Mesh(new PlaneGeometry(2, 2), material);
  quad.frustumCulled = false;
  return quad;
};

export class Ink {
  canvas = document.createElement('canvas');
  camera = new PerspectiveCamera(46, 1, 0.08, 420);
  scene = new Scene();
  props = new Scene();
  actors = new Object3D();
  env = new Object3D();
  mat = {} as Record<Medium, ShaderMaterial>;
  private gpu?: WebGLRenderer;
  software?: Raster;
  castMembers = new Scene();
  private sunCam = new OrthographicCamera(-44, 44, 44, -44, 0.5, 192);
  private depthMat = new MeshBasicMaterial({ side: DoubleSide });
  private cast = target(2048);
  private moving = target(1024);
  private followCam = new OrthographicCamera(-40, 40, 40, -40, 0.1, 152);
  private aim = new Vector3();
  private picture = target(32);
  private night;
  private print;
  private needsSun = true;
  private ratio = 1;
  private width = 0;
  private height = 0;
  private cap = 1.6;
  private queuedFit = false;
  private frames = 0;
  private last = 0;
  private budget = 0;
  private lastAdjust = 0;
  private wasCover = false;
  private uniforms = {
    lightDir: { value: new Vector3(-0.67, 0.94, 0.36).normalize() },
    sunDir: { value: new Vector3(0.23, 0.21, -1).normalize() },
    haze: { value: new Vector3(0.702, 0.865, 0.943) },
    lightSpace: { value: new Matrix4() },
    shadowMap3D: { value: this.cast.depthTexture },
    movingMap: { value: this.moving.depthTexture },
    actorsSpace: { value: new Matrix4() },
    paper: { value: paperTexture() },
    shadowTexel: { value: 1 / this.cast.width },
    elapsed: { value: 0 },
    planningRange: { value: 0 },
    breeze: { value: 0 },
    cloud: { value: 0 },
    dusk: { value: 0 },
    fogFalloff: { value: 0.0051 },
    solarRadius: { value: 0.087 },
    cover: { value: 0 },
    orientation: { value: this.camera.matrixWorld },
    unproject: { value: this.camera.projectionMatrixInverse },
    sceneColor: { value: this.picture.texture },
    sceneDepth: { value: this.picture.depthTexture },
    stepPixel: { value: new Vector2() },
    nearClip: { value: 0.08 },
    farClip: { value: 420 },
    lineWidth: { value: 1.1 },
  };
  constructor() {
    this.canvas.id = 'k-world';
    const context = this.canvas.getContext('webgl2', {
      alpha: false,
      antialias: false,
      powerPreference: 'high-performance',
      stencil: false,
    });
    if (context) {
      this.gpu = new WebGLRenderer({
        canvas: this.canvas,
        context,
        antialias: false,
        alpha: false,
        powerPreference: 'high-performance',
        stencil: false,
      });
      this.gpu.autoClear = false;
    } else this.software = new Raster(this.canvas);
    this.canvas.dataset.renderer = this.software ? 'software' : 'webgl2';
    for (const key of media)
      this.mat[key] = new ShaderMaterial({
        side: DoubleSide,
        transparent: key === 'contact' || key === 'smoke',
        depthWrite: key !== 'contact' && key !== 'smoke',
        forceSinglePass: true,
        uniforms: this.uniforms,
        vertexShader: vertex,
        fragmentShader: pigment,
        defines: { [key.toUpperCase()]: 1 },
      });
    this.scene.add(this.env, this.actors);
    this.night = graph(sky, this.uniforms);
    this.print = graph(finish, this.uniforms);
    this.canvas.addEventListener('webglcontextrestored', () => {
      this.needsSun = true;
      this.draw();
    });
  }
  setSun(x: number, y: number, z: number, r: number) {
    this.uniforms.sunDir.value.set(x, y, z).normalize();
    this.uniforms.solarRadius.value = r;
  }
  begin(isCover: boolean) {
    disposeTree(this.env);
    disposeTree(this.props);
    disposeTree(this.actors);
    disposeTree(this.castMembers);
    this.needsSun = true;
    this.wasCover = isCover;
    this.uniforms.cover.value = +isCover;
    this.uniforms.lightDir.value.set(-0.65, 0.92, isCover ? 0.55 : 0.38).normalize();
    const size = isCover ? 14 : 48;
    Object.assign(this.sunCam, { left: -size, right: size, top: size, bottom: -size });
    this.sunCam.updateProjectionMatrix();
    this.camera.near = this.uniforms.nearClip.value = isCover ? 0.12 : 0.09;
    this.setSun(0.29, 0.26, -1, 0.086);
    this.climate('clear', true);
    this.last = 0;
    this.frames = 0;
    this.budget = 0;
  }
  climate(kind: string, instant = false) {
    const u = this.uniforms,
      a = instant ? 1 : 0.043;
    const weather =
      kind === 'clear'
        ? 0
        : kind === 'hot'
          ? 0.03
          : kind === 'wind'
            ? 0.26
            : kind === 'mist'
              ? 0.64
              : kind === 'rain'
                ? 0.92
                : 0.78;
    u.cloud.value += (weather - u.cloud.value) * a;
    u.fogFalloff.value +=
      ((kind === 'mist' ? 0.025 : kind === 'snow' ? 0.011 : this.wasCover ? 0.0062 : 0.0066) -
        u.fogFalloff.value) *
      a;
    u.breeze.value = kind === 'wind' ? 3.1 : kind === 'rain' ? 2 : 0;
    const mist = u.haze.value,
      gray = u.cloud.value;
    mist.set(0.703 + gray * 0.093, 0.863 - gray * 0.027, 0.957 - gray * 0.081);
  }
  shade() {
    this.needsSun = true;
  }
  fit(w: number, h: number) {
    if (!(w > 0 && h > 0)) return;
    const ratio = Math.min(
      this.software ? devicePixelRatio : Math.max(1.12, devicePixelRatio),
      this.cap,
      Math.sqrt((this.software ? (this.wasCover ? 585000 : 307200) : 2560000) / (w * h)),
    );
    if (w === this.width && h === this.height && ratio === this.ratio) return;
    this.width = w;
    this.height = h;
    this.ratio = ratio;
    const x = Math.round(w * ratio),
      y = Math.round(h * ratio);
    if (this.gpu) this.gpu.setSize(x, y, false);
    else this.software!.size(x, y);
    this.picture.setSize(x, y);
    this.uniforms.stepPixel.value.set(1 / x, 1 / y);
    this.uniforms.lineWidth.value = clamp(y * (this.wasCover ? 0.0019 : 0.00115), 1, 2.1);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }
  draw(time = this.uniforms.elapsed.value, planningRange = 0) {
    this.uniforms.planningRange.value = planningRange;
    const { gpu, camera, uniforms: u } = this;
    if (this.queuedFit) {
      this.queuedFit = false;
      this.fit(this.width, this.height);
    }
    u.elapsed.value = time;
    u.dusk.value = this.wasCover ? 0 : clamp((Math.sin(time / 14 - 1.9) - 0.15) * 1.19);
    camera.updateMatrixWorld();
    if (!gpu) {
      this.software!.draw(
        camera,
        this.env,
        this.props,
        this.actors,
        this.castMembers,
        u.lightDir.value,
        u.sunDir.value,
        u.solarRadius.value,
        u.cloud.value,
        u.fogFalloff.value,
        this.needsSun,
        u.dusk.value,
      );
      this.needsSun = false;
      return;
    }
    if (this.needsSun) {
      this.needsSun = false;
      this.sunCam.position.copy(u.lightDir.value).multiplyScalar(81);
      this.sunCam.lookAt(0, 0, 0);
      this.sunCam.updateMatrixWorld();
      u.lightSpace.value.multiplyMatrices(this.sunCam.projectionMatrix, this.sunCam.matrixWorldInverse);
      this.props.overrideMaterial = this.depthMat;
      gpu.setRenderTarget(this.cast);
      gpu.clear();
      gpu.render(this.props, this.sunCam);
      this.props.overrideMaterial = null;
    }
    const center = this.aim,
      sc = this.followCam;
    const reach = this.wasCover ? 3.32 : camera.position.y < 11 ? 15 : 37;
    center.set(0, 0, 0);
    if (!this.wasCover && reach < 37) {
      camera.getWorldDirection(center);
      center.multiplyScalar(5.8).add(camera.position);
      center.x = Math.round(center.x * 8) / 8;
      center.y = 0;
      center.z = Math.round(center.z * 8) / 8;
    }
    if (sc.top !== reach) {
      Object.assign(sc, { top: reach, bottom: -reach, left: -reach, right: reach });
      sc.updateProjectionMatrix();
    }
    sc.position.copy(u.lightDir.value).multiplyScalar(77).add(center);
    sc.lookAt(center);
    sc.updateMatrixWorld();
    u.actorsSpace.value.multiplyMatrices(sc.projectionMatrix, sc.matrixWorldInverse);
    this.castMembers.overrideMaterial = this.depthMat;
    gpu.setRenderTarget(this.moving);
    gpu.clear();
    gpu.render(this.castMembers, sc);
    this.castMembers.overrideMaterial = null;
    gpu.setRenderTarget(this.picture);
    gpu.clear();
    gpu.render(this.night, camera);
    gpu.render(this.scene, camera);
    gpu.render(this.props, camera);
    gpu.render(this.castMembers, camera);
    gpu.setRenderTarget(null);
    gpu.render(this.print, camera);
    // Only lower resolution on sustained pressure. Geometry, UI and the simulation stay intact.
    const t = performance.now(),
      interval = t - this.last;
    this.last = t;
    if (interval > 0 && interval < 450 && t - this.lastAdjust > 1200) {
      this.budget += interval;
      if (++this.frames >= 40) {
        const mean = this.budget / this.frames;
        const next =
          mean > (this.wasCover ? 56 : 33)
            ? Math.max(0.62, this.ratio * 0.82)
            : mean < (this.wasCover ? 35 : 19)
              ? Math.min(1.6, this.cap + 0.09)
              : this.cap;
        if (next !== this.cap) {
          this.lastAdjust = t;
          this.cap = next;
          this.queuedFit = true;
        }
        this.budget = 0;
        this.frames = 0;
      }
    }
  }
}
