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
  LessEqualCompare,
  LinearMipmapLinearFilter,
  DoubleSide,
  MeshBasicMaterial,
  DataTexture,
  RedFormat,
  RepeatWrapping,
  Object3D,
} from 'three';
import { finishes, reliefTexture, GroundWash, groundTint, atmosphere } from './surfaces.ts';
import { pathDistance, river, bridgeZ } from './land.ts';
import { Raster } from './raster.ts';
import { quality, rendering } from './quality.ts';
import { clamp, Finish, seed, disposeTree } from './geometry.ts';

// The long farm lens puts the camera well behind the playable ground.
// Exclude that extra distance from aerial perspective in both renderers.
const planFogOffset = 0.76;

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
attribute float finishId;
varying float surface;
varying vec3 objectPoint;
varying vec3 hue,world,softNormal;
#if defined(SMOKE) || defined(CONTACT)
 varying vec3 local;
#endif
varying vec4 sundial;
uniform mat4 lightSpace;
uniform float elapsed,breeze,planningRange;
void main() {
  vec4 p=vec4(position,1.);
  objectPoint=position;
  #ifdef STONE
    if (abs(finishId-${Finish.embers}.)<.25) {
      float h=smoothstep(.3,1.72,p.y);
      float phase=p.x*8.1+p.z*6.4+elapsed*8.72;
      p.x+=h*(.181*sin(phase)+.13*sin(3.47*elapsed));
      p.y+=h*(.29*sin(phase*.69)+.095*sin(elapsed*19.51));
      p.z+=h*.11*cos(phase*.9);
    }
  #endif
  surface=finishId;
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
uniform highp sampler2DShadow shadowMap3D,movingMap;
uniform mat4 actorsSpace;
uniform vec3 lightDir,sunDir,haze;
uniform float shadowTexel,cloud,elapsed,fogFalloff,dusk,planningRange,cover;
${finishes}
${noise}
${groundTint}
#ifdef EARTH
${pathDistance}
#endif
// Linear comparison samplers perform four depth comparisons per tap on
// WebGL 2 hardware. A rotated four-tap kernel softens the static shadows.
float occlusion(vec3 p,float bias){
  if(any(greaterThan(abs(p),vec3(.995)))) return 1.;
  p=p*.5+.5;
  vec2 a=vec2(.79,.36)*shadowTexel;
  vec2 b=vec2(a.y,-a.x);
  float exposed=.25*(texture(shadowMap3D,vec3(p.xy-a,p.z-bias))
    +texture(shadowMap3D,vec3(p.xy+a,p.z-bias))
    +texture(shadowMap3D,vec3(p.xy-b,p.z-bias))
    +texture(shadowMap3D,vec3(p.xy+b,p.z-bias)));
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
 float direct=max(0.,dot(n,lightDir));
 float lit=occlusion(sundial.xyz,.000172+shadowTexel*(.24+.78*(1.-direct)));
 vec3 st=(actorsSpace*vec4(world,1.)).xyz*.5+.5;
 if(all(greaterThan(st,vec3(.0)))&&all(lessThan(st,vec3(1.)))){
   float castShade=texture(movingMap,vec3(st.xy,st.z-.00025-.00036*(1.-direct)));
   lit=min(lit,.11+.89*castShade);
 }
 float rough,metal,glow;
 vec3 base=materialPaint(hue,n,rough,metal,glow);
 vec4 ground=groundWash(world.xz);
 #ifdef EARTH
   vec2 q=world.xz;
   vec4 grass=paint(q*.117);
   float growth=grass.r*1.17+paint(q*.024).r*.53+grass.a*.47-1.03;
   float winter=smoothstep(.57,.81,hue.b);
   vec3 grassTone=mix(vec3(.72,.84,.86),vec3(1.045,.993,.83),smoothstep(-.42,.57,growth));
   base*=mix(grassTone,vec3(.985,1.,1.028),winter);
   base+=vec3(.054,.031,.014)*smoothstep(.34,.65,growth);
   float worn=smoothstep(.054,.47,ground.g+(.59-grass.r)*.12);
   vec3 yard=mix(vec3(.57,.407,.245),vec3(.84,.739,.613),winter);
   base=mix(base,yard*(.79+.42*grass.r+.21*(grass.a-.5)),worn*.84);
   float bank=abs(q.x-${river(bridgeZ)});
   float shoulder=distanceToRoad(q);
   if(cover<.5 && abs(shoulder)<2.3){
     vec4 grit=paint(q*.82);
     vec4 scratches=paint(q*vec2(.18,1.32));
     float grain=grit.r*.51+grit.a*.23+grass.r*.49-.598;
     float width=abs(shoulder)+grain*.66+scratches.r*.18-.061;
     float rut=abs(abs(shoulder)-.55+(scratches.r-.5)*.095);
     float track=1.-smoothstep(.04,.29,rut);
     float border=1.-smoothstep(.84,1.25,width);
     float shade=.73+.35*grass.r+.26*grain+.136*scratches.r;
     vec3 gravel=mix(vec3(.739,.553,.372),vec3(.851,.711,.527),track*.42+grit.r*.46);
     gravel=mix(gravel,vec3(.673,.655,.599),winter);
     gravel*=shade*(.86+.16*border-.17*smoothstep(.24,.35,rut)*scratches.r);
     gravel+=vec3(.19,.14,.073)*smoothstep(.70,.89,grit.a);
     float grassTufts=(1.-smoothstep(.035,.34,abs(shoulder)))*smoothstep(.41,.72,grass.r);
     base=mix(base,gravel,border*(1.-grassTufts*.44)*smoothstep(3.43,4.47,bank)
       *(1.-smoothstep(52.,59.,abs(q.x))));
   }
 #endif
 #ifdef MOUNTAIN
   vec4 fleck=paint(world.xz*.024+world.y*.023);
   base*=.8+fleck.r*.39;
   base=mix(base,vec3(.85,.846,.87),smoothstep(29.,45.,world.y+fleck.r*15.)*smoothstep(.32,.73,n.y));
 #endif
 #ifdef STREAM
   vec2 q=vec2(world.x,world.z);
   vec4 wave=paint(q*vec2(.26,.15)+vec2(.02,-.14)*elapsed);
   vec4 foam=paint(q*vec2(.58,.41)-vec2(.017,.25)*elapsed+wave.r*.13);
   n=normalize(vec3((wave.g-.5)*.61+(foam.b-.5)*.18,1.,(wave.b+foam.g-1.)*.21));
   float channel=abs(q.x-36.6-sin(.161*q.y)*1.5-cos(.31*q.y)*1.27);
   float shallows=smoothstep(.15,2.32,channel+wave.r*.52);
   base=mix(vec3(.061,.29,.352),vec3(.317,.69,.594),shallows)*(.83+wave.r*.35);
   rough=.22;
 #endif
 float clouds=paint(world.xz*vec2(.021,.013)+vec2(elapsed*.0034,0.)).r;
 lit*=mix(.73,1.,smoothstep(.27,.66,clouds));
 vec3 color=sunlight(base,n,-v,rough,metal,lit);
 #if defined(EARTH) || defined(STREAM) || defined(LEAF)
   color*=1.-ground.r*vec3(.6,.55,.41);
 #endif
 #ifdef STONE
   color*=1.-ground.r*vec3(.56,.52,.44)*(1.-smoothstep(-.04,.93,world.y));
 #endif
 #ifdef STREAM
   float fresnel=pow(1.-abs(dot(v,n)),3.);
   color=mix(color,vec3(.641,.813,.848),.08+.63*fresnel);
   color+=vec3(.682,.808,.797)*smoothstep(1.31,1.55,wave.r+foam.r)*(.32+shallows);
   color+=vec3(.69,.64,.41)*smoothstep(.67,.89,foam.a)*(.21+fresnel);
 #endif
 #if defined(LEAF) || defined(WOODLAND)
   float through=pow(max(dot(v,lightDir),0.),2.);
   color+=base*vec3(.56,.45,.14)*through*lit;
 #endif
 #ifdef FLAT
   color=hue;
 #endif
 float away=max(0.,dist-11.-${planFogOffset}*planningRange);
 float fog=1.-exp(-away*fogFalloff);
 float towardSun=pow(max(.0,dot(v,sunDir)),8.);
 fog*=.68+.32*smoothstep(-.13,.18,v.y);
 fog=clamp(fog+cloud*.067,.0,.88);
 #ifdef MOUNTAIN
   fog*=.77;
 #endif
 vec3 mist=mix(haze,vec3(1.,.796,.536),.49*towardSun);
 color=mix(color,mist,fog);
 color=mix(color,color*vec3(.79,.91,1.03)+vec3(.022,.035,.06),cloud*.63);
 color+=vec3(.093,.056,.022)*towardSun*smoothstep(3.,23.,dist)*(1.-cloud);
 vec3 blueNight=color*vec3(.393,.511,.744)+vec3(.013,.024,.082);
 color=mix(color,blueNight,dusk);
 color+=vec3(.105,.047,.013)*sin(3.14159*dusk)*lit*direct;
 float flicker=.914+.06*sin(10.6*elapsed)+.024*cos(29.*elapsed);
 float shine=ground.b*flicker*.83+ground.a*.72;
 color+=shine*(.43+dusk*.68)*vec3(.92,.424,.094)*(1.-smoothstep(.72,3.6,world.y));
 vec3 lightColor=vec3(1.,.45+.426*base.g,.085+.401*base.b);
 #ifdef STONE
   if(isSurface(${Finish.lamp}.)) {
     float panes=1.-smoothstep(.04,.39,abs(objectPoint.y-1.18));
     lightColor*=vec3(1.,.92+.123*panes,.77+.394*panes);
     glow*=.832+.13*dusk+.037*sin(3.83*elapsed+world.z*1.12);
   }
 #endif
 #ifdef STONE
   if(isSurface(${Finish.embers}.)) lightColor=vec3(1.,.038+.95*base.g,base.b*.74);
 #endif
 color=mix(color,lightColor,glow);
 gl_FragColor=vec4(color,1.-glow);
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
  vec3 c=mix(horizon,vec3(.334,.656,.803),smoothstep(.018,.39,y));
  c=mix(c,vec3(.144,.363,.625),smoothstep(.29,.88,y));
  float cloudbank=smoothstep(.471,.568,horizontal+streak*.028)*smoothstep(.035,.173,y);
  vec3 cotton=mix(vec3(.613,.733,.831),vec3(1.,.923,.807),smoothstep(.475,.67,horizontal+.074*streak));
  c=mix(c,cotton,cloudbank*.927);
  c+=vec3(.037,.028,.022)*(streak-.46);
  c+=vec3(.227,.117,.037)*light+vec3(.27,.177,.093)*exp(-d*11.);
  c=mix(c,vec3(1.,.877,.631),.37*light);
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
uniform sampler2D sceneColor,sceneDepth,scattering;
uniform float dusk;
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
  float contact=dot(nearby,vec4(.098))*(1.-smoothstep(21.,72.,z));
  // A wider ring picks up the foot of a wall or a tree, even at farm scale.
  vec2 lobe=d*vec2(2.39,1.63);
  vec2 side=vec2(-d.x*1.63,d.y*2.39);
  vec4 ring=vec4(depth(tex+lobe),depth(tex+side),depth(tex-lobe),depth(tex-side));
  vec4 change=(z-ring)/max(z,.4);
  vec4 cavity=smoothstep(vec4(.009),vec4(.058),change)*(1.-smoothstep(vec4(.07),vec4(.23),change));
  contact+=dot(cavity,vec4(.098));
  c*=vec3(1.)-contact*vec3(1.,.88,.78);
  vec2 p=tex-.5;
  float vignette=dot(p,p);
  float n=texture2D(paper,gl_FragCoord.xy/256.).r-.5;
  c=(c-.39)*1.096+.375;
  c+=vec3(.009,.011,.034)*(1.-smoothstep(.149,.45,dot(c,luminance)));
  c+=vec3(.041,.009,-.024)*smoothstep(.46,.89,dot(c,luminance));
  vec2 soft=textureLod(scattering,tex,.43).rg;
  vec2 wide=textureLod(scattering,tex,1.96).rg;
  float aura=soft.r*.16+wide.r*.49+textureLod(scattering,tex,3.36).r*.51;
  c+=vec3(1.,.53,.125)*aura*(.86+.84*dusk)*(1.-c*.62);
  float beam=soft.g*.46+wide.g*.54;
  c+=beam*vec3(.131,.084,.037)*(1.-.62*c);
  c=c*(1.-.44*vignette*vignette)+n*.007;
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
function target(side: number, shadow = false) {
  const rt = new WebGLRenderTarget(side, side, { magFilter: LinearFilter, minFilter: LinearFilter });
  rt.depthTexture = new DepthTexture(side, side);
  if (shadow) {
    rt.depthTexture.compareFunction = LessEqualCompare;
    rt.depthTexture.magFilter = rt.depthTexture.minFilter = LinearFilter;
  }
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
  private cast = target(2048, true);
  private moving = target(1024, true);
  private followCam = new OrthographicCamera(-40, 40, 40, -40, 0.1, 152);
  private aim = new Vector3();
  private picture = target(32);
  private scatter = new WebGLRenderTarget(16, 16, {
    minFilter: LinearMipmapLinearFilter,
    magFilter: LinearFilter,
    generateMipmaps: true,
    depthBuffer: false,
  });
  private air;
  private night;
  private print;
  private needsSun = true;
  private ratio = 1;
  private width = 0;
  private height = 0;
  private cap = 1.6;
  private queuedFit = false;
  private scatterScale = 0;
  private frames = 0;
  private last = 0;
  private budget = 0;
  private lastAdjust = 0;
  private wasCover = false;
  ground = new GroundWash();
  private uniforms = {
    wash: { value: this.ground.map },
    lightDir: { value: new Vector3(-0.67, 0.94, 0.36).normalize() },
    sunDir: { value: new Vector3(0.23, 0.21, -1).normalize() },
    haze: { value: new Vector3(0.702, 0.865, 0.943) },
    lightSpace: { value: new Matrix4() },
    shadowMap3D: { value: this.cast.depthTexture },
    movingMap: { value: this.moving.depthTexture },
    actorsSpace: { value: new Matrix4() },
    paper: { value: paperTexture() },
    relief: { value: reliefTexture() },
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
    scattering: { value: this.scatter.texture },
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
    } else this.software = new Raster(this.canvas, this.ground);
    this.canvas.dataset.renderer = this.software ? 'software' : 'webgl2';
    // All scenes share this engine for the lifetime of the document.
    window.patch?.addEventListener?.('qualitychange', () => {
      this.queuedFit = true;
      this.budget = this.frames = 0;
    });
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
    // Resolve only the uncovered sky pixels, before drawing smoke.
    this.night.material.depthTest = true;
    this.night.renderOrder = 800;
    this.scene.add(this.night);
    this.air = graph(atmosphere, this.uniforms);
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
    this.ground.clear();
    this.uniforms.cover.value = +isCover;
    this.uniforms.lightDir.value.set(-0.84, 0.96, isCover ? 0.16 : -0.39).normalize();
    const size = isCover ? 14 : 48;
    Object.assign(this.sunCam, { left: -size, right: size, top: size, bottom: -size });
    this.sunCam.updateProjectionMatrix();
    this.camera.near = this.uniforms.nearClip.value = isCover ? 0.12 : 0.09;
    this.setSun(0.29, 0.26, -1, 0.063);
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
    mist.set(0.678 + gray * 0.104, 0.802 + gray * 0.02, 0.873 + gray * 0.017);
  }
  shade() {
    this.needsSun = true;
  }
  fit(w: number, h: number) {
    if (!(w > 0 && h > 0)) return;
    const level = quality();
    const budget = rendering(level, devicePixelRatio, this.cap, matchMedia('(pointer: coarse)').matches);
    const ratio = Math.min(
      this.software ? Math.min(devicePixelRatio, budget.ratio) : budget.ratio,
      Math.sqrt((this.software ? (this.wasCover ? 585000 : 307200) : 2560000) / (w * h)),
    );
    this.canvas.dataset.quality = level;
    if (w === this.width && h === this.height && ratio === this.ratio && this.scatterScale === budget.scatter) return;
    if (this.gpu && this.cast.width !== budget.shadow) {
      this.cast.setSize(budget.shadow, budget.shadow);
      this.moving.setSize(budget.shadow / 2, budget.shadow / 2);
      this.uniforms.shadowTexel.value = 1 / budget.shadow;
      this.needsSun = true;
    }
    this.width = w;
    this.height = h;
    this.ratio = ratio;
    const x = Math.round(w * ratio),
      y = Math.round(h * ratio);
    if (this.gpu) this.gpu.setSize(x, y, false);
    else this.software!.size(x, y);
    this.picture.setSize(x, y);
    this.scatterScale = budget.scatter;
    this.scatter.setSize(Math.ceil(x * this.scatterScale), Math.ceil(y * this.scatterScale));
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
        planFogOffset * planningRange,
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
    gpu.render(this.scene, camera);
    gpu.render(this.props, camera);
    gpu.render(this.castMembers, camera);
    gpu.setRenderTarget(this.scatter);
    gpu.render(this.air, camera);
    gpu.setRenderTarget(null);
    gpu.render(this.print, camera);
    // Only lower resolution on sustained pressure. Geometry, UI and the simulation stay intact.
    const t = performance.now(),
      interval = t - this.last;
    this.last = t;
    if (interval > 0 && interval < 650 && t - this.lastAdjust > 700) {
      this.budget += interval;
      // Recover quickly from a very slow start. Require a longer sample
      // before raising quality or reacting to a single expensive frame.
      this.frames++;
      if (this.frames >= 40 || (this.frames >= 10 && this.budget > this.frames * 85)) {
        const mean = this.budget / this.frames;
        const next =
          mean > (this.wasCover ? 56 : 33)
            ? Math.max(0.62, this.ratio * (mean > 85 ? 0.66 : 0.82))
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
