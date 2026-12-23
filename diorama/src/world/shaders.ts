import { masks } from './foliage.ts';
// All authored colours are sRGB; lighting, GGX highlights and torch attenuation are linear.
export const vertex = /*glsl*/ `
attribute vec4 paint;
varying vec3 world, N, base;
varying float kind,scenery;
varying vec3 modelPoint;
varying vec4 lightSpace,castSpace;
uniform mat4 sunMatrix, castMatrix;
uniform float t, wind;
void main(){
 vec4 pos=vec4(position,1.);
 vec3 norm=normal;
 scenery=1.;
 modelPoint=position;
 #ifdef USE_INSTANCING
  scenery=0.;
  pos=instanceMatrix*pos;
  mat3 i=mat3(instanceMatrix);
  modelPoint*=vec3(length(i[0]),length(i[1]),length(i[2]));
  norm=i*(norm/vec3(dot(i[0],i[0]),dot(i[1],i[1]),dot(i[2],i[2])));
 #endif
 pos=modelMatrix*pos;
 kind=floor(255.*paint.a+.5);
 world=pos.xyz;
 base=paint.rgb;
 N=normalize(mat3(modelMatrix)*norm);
 if(kind==18.) {
   float a=base.r*8.31-t*4.66+base.g*1.2;
   world.z+=base.r*wind*2.83*sin(a);
   world.y+=cos(a+t*.7)*wind*base.r*1.73;
   N=normalize(N+vec3(.45*cos(a),.24*sin(a),0.));
 }else if(kind==15.) {
   float loose=smoothstep(1.,28.,-position.y);
   float a=position.y*.243+position.x*.137+t*6.67;
   float ripple=wind*loose;
   // Ripple along the local cape normal even if the fighter turns.
   vec3 billow = vec3(0.,cos(a+t)*1.31+.51*sin(a*1.3),sin(a)*2.42+sin(a*1.71+t)*1.25);
   #ifdef USE_INSTANCING
    billow = mat3(instanceMatrix)*billow;
   #endif
   world+=billow*ripple;
   N=normalize(N+vec3(.45*cos(a),.24*sin(a),0.)*.41*ripple);
 }else if(kind>21.5&&kind<28.5){
   float a=world.x*.039+world.z*.021+t*2.13;
   world.x+=base.g*wind*(sin(a)+.36*sin(a*1.41-t*.39))*(kind>25.5?1.11:1.62);
   world.z+=base.g*wind*cos(a)*.79;
 }else if(kind==5.||kind==6.||kind==16.){
   float a=world.x*.011+world.z*.023+t*1.86;
   world.x+=wind*(sin(a)+.4*sin(world.z*.088+t*2.))*(kind==6.?.53:1.24);
 }else if(kind==9.){
    float a=position.y*.53-t*8.+position.z*.57;
    float lift=max(0.,position.y*.055);
    world.x+=lift*(1.83*sin(a*.72)+.88*cos(a)+.82);
    world.y+=lift*1.71*sin(a+position.x);
    world.z+=lift*1.31*cos(a*.74-world.x*.061);
 }else if(kind==10.){
    world.y+=.52*sin(.05*world.z-t)+.33*sin(.08*world.x+t);
 }
 lightSpace=sunMatrix*vec4(world,1.);
 castSpace=castMatrix*vec4(world,1.);
 gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`;

export const fragment = /*glsl*/ `
varying vec3 world,N,base;
varying float kind,scenery;
varying vec3 modelPoint;
varying vec4 lightSpace,castSpace;
uniform vec3 sun, sky, bounce, sunlight, haze, eye, focus;
uniform float t, dark, rain, fog, falloff;
uniform highp sampler2DShadow shade, castMap;
uniform sampler2D grain, land, limestone, timber;
uniform float castBias,castWeight;
uniform vec4 slab;
uniform float texel;
uniform vec4 fires[8];


float sat(float v){return clamp(v,0.,1.);}
// Perturb the geometric normal in the coordinate system of the projection.
vec3 bump(vec3 n,vec3 axis,vec2 slope){
   vec3 t0=axis.x>.5?vec3(0.,0.,1.):vec3(1.,0.,0.);
   vec3 t1=axis.y>.5?vec3(0.,0.,1.):vec3(0.,1.,0.);
   vec3 s=(t0*slope.x+t1*slope.y);
   return normalize(n+s-n*dot(n,s));
}
// Hardware PCF performs the four depth comparisons for each bilinear
// sample. The rotated pairs soften the penumbra without a full filter pass.
float shadow(vec3 n){
 vec3 p=lightSpace.xyz*.5+.5;
 if(any(lessThan(p,vec3(.002)))||any(greaterThan(p,vec3(.998))))return 1.;
 p.z-=texel*(.41+.99*(1.-sat(dot(n,sun))));
 vec3 a=texel*vec3(.86,.41,0.), b=vec3(-a.y,a.x,0.);
 return .25*(texture(shade,p+a)+texture(shade,p-a)+texture(shade,p+b)+texture(shade,p-b));
}
float actors(vec3 n){
 if(castWeight<.1)return 1.;
 vec3 p=castSpace.xyz*.5+.5;
 if(any(lessThan(p,vec3(.003)))||any(greaterThan(p,vec3(.997))))return 1.;
 p.z-=castBias*(.59+1.57*(1.-sat(dot(n,sun))));
 vec3 d=vec3(.421,-.32,0.)/1024.;
 return .36+.32*(texture(castMap,p+d)+texture(castMap,p-d));
}
vec3 spec(vec3 n,vec3 l,vec3 v,float rough,vec3 f0) {
 vec3 h=normalize(v+l);
 float nl=sat(dot(n,l)),nh=sat(dot(n,h)),nv=max(.06,dot(n,v)),hv=sat(dot(h,v));
 float a=rough*rough, a2=a*a, f=(nh*a2-nh)*nh+1.;
 float D=a2/max(.0001,3.14159*f*f);
 float k=(rough+1.)*(rough+1.)*.125;
 float G=.25/max(.0001,(nl*(1.-k)+k)*(nv*(1.-k)+k));
 vec3 F=f0+(1.-f0)*pow(1.-hv,5.);
 return min(vec3(3.4),D*G*F*nl);
}
vec3 tone(vec3 c){
  c=max(vec3(.0),c);
  c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);
  return pow(sat(1.)*clamp(c,0.,1.),vec3(.48));
}
void main(){
 vec3 n=normalize(N);
 float id=floor(kind+.5);
 vec3 v=eye;
 vec3 m=modelPoint;
 vec3 k=abs(n);
 vec3 axis=k.y>max(k.x,k.z)?vec3(0.,1.,0.):k.x>k.z?vec3(1.,0.,0.):vec3(0.,0.,1.);
 vec2 tuv=axis.y>.5?m.xz:axis.x>.5?m.zy:m.xy;
 vec2 uv=(m.xz+vec2(.79,1.61)*m.y)*.0094;
 vec3 brush=texture2D(grain,uv).rgb;
 vec3 detail=texture2D(grain,uv*4.2).rgb;
 float patina=(brush.r-.5)*.205+(brush.b-.5)*.137+(detail.r-.5)*.145;
 float rough=.81;
 float metalness=0.;
 vec3 c=base;
 float wet=rain;
 float glow=0.;
 if(id==18.){
   // Krstaš. Flared arms and stitched double edge from the original ceremonial banner.
   vec2 uv=base.xy;
   vec2 a=abs(uv-.5);
   vec2 d=a*vec2(1.,.69);
   float bridge=max(d.x,d.y);
   float width=.039+pow(min(bridge/.222,1.),2.35)*.045;
   bool crossMark=bridge<.222 && min(d.x,d.y)<width;
   bool inset=max(a.x*1.02,a.y)<.485 && max(a.x*.974,a.y)>.42;
   c=vec3(base.b*1.12,.113,.086);
   if(crossMark || inset)c=vec3(1.,.907,.707);
   if(a.y<.038 && (abs(uv.x-.460)<.006 || abs(uv.x-.485)<.006 ||
      abs(uv.x-.535)<.006 || (a.y<.006 && a.x>.015 && uv.x>.46 && uv.x<.486))) c=vec3(.62,.09,.051);
   patina*=.35;
   if(dot(n,v)<0.)n=-n;
   glow=.043;
   c*=.91+.085*cos(uv.x*29.-t*2.+uv.y);
 }else if(id==13.){
   vec2 st=(world.xz-slab.xy)*slab.zw;
   vec4 tex=texture2D(land,st);
   c=tex.rgb*base;
   float dirt=tex.a;
   vec4 gravel=texture2D(limestone,m.xz*.0097);
   rough=.91-.34*wet+.16*(gravel.a-.5);
   n=bump(n,axis,(gravel.rg-.5)*.32);
   float worn=smoothstep(.62,.86,gravel.a+.21*(brush.b-.5));
   c=mix(c,vec3(.458,.371,.269),worn*.31);
   patina+=.599*(gravel.b-.5)+.071*(gravel.a-.5);
 } else if(id==0.||id==12.){
   vec4 grit=texture2D(limestone,tuv*.0123);
   vec4 seam=texture2D(limestone,tuv.yx*vec2(.0061,.0056)+.38);
   n=bump(n,axis,(grit.rg-.5)*.285+(seam.gr-.5)*.095);
   float powder=smoothstep(.61,.91,grit.a+.36*(brush.b-.54)+.25*(seam.a-.5));
   float stain=smoothstep(.4,.91,1.-seam.a+.27*(grit.a-.5));
   patina+=.41*(grit.b-.5)+.245*(seam.b-.5)+.061*powder-.136*stain;
   c*=mix(vec3(1.),vec3(1.056,.967,.807),powder*.81+stain*.29);
   rough=(id==0.?.759:.571)-.29*wet+.23*(grit.a-.5);
 }else if(id==1.) {
   vec2 cut=axis.y>.5?tuv:tuv.yx;
   vec4 oak=texture2D(timber,cut*vec2(.00687,.0187));
   vec4 stain=texture2D(limestone,tuv*.0127);
   vec2 slope=axis.y>.5?oak.rg:oak.gr;
   n=bump(n,axis,(slope-.5)*.402+(stain.rg-.5)*.09);
   c=mix(c,vec3(.564,.508,.433),smoothstep(.43,1.,oak.a+.21*(brush.b-.5))*.537);
   patina+=.676*(oak.b-.5)+.133*(stain.b-.5);
   rough=.69-.27*wet+.17*(oak.a-.5);
 }else if(id==2.||id==3.) {
   vec4 scar=texture2D(limestone,tuv*.0159);
   vec4 mill=texture2D(timber,tuv*vec2(.0091,.0179));
   float oxide=smoothstep(.517,.824,scar.a+.28*(mill.a-.5)+.145*(brush.r-.5));
   float rust=oxide*(id==2.?.72:.24)*mix(.97,.18,smoothstep(.47,.7,c.b));
   c=mix(c,id==2.?vec3(.463,.238,.132):vec3(.227,.181,.073),rust);
   n=bump(n,axis,(scar.rg-.5)*(.19+.31*rust)+(mill.rg-.5)*.086);
   metalness=(id==2.?.867:.69)*(1.-rust);
   rough=.308+.446*rust+.127*(scar.b-.5)+.16*(mill.a-.5);
   patina=.27*patina+.252*(mill.b-.5)+.319*(scar.b-.5);
 }else if(id==4.||id==15.) {
   vec4 thread=texture2D(timber,(m.xz+vec2(-.33,.82)*m.y)*.032);
   patina+=.367*(thread.b-.5);
   n=bump(n,axis,(thread.rg-.5)*.11);
   rough=.784+.18*(thread.a-.5);
   if(id==15.&&dot(n,v)<0.)n=-n;
 }else if(id==19.||id==20.){
   vec4 grainy=texture2D(timber,tuv.yx*.043);
   n=bump(n,axis,(grainy.gr-.5)*.291);
   patina+=.61*(grainy.b-.5);
   rough=id==19.?.523:.657;
 }else if(id==5.||id==6.||id==16.) {
   if(n.y<0.)n=-n;
   n=normalize(n+vec3(0.,.46,0.));
   patina*=.85;
 }else if(id==7.) {rough=.51;patina*=.19;}
 else if(id==8.) {glow=1.73;patina=0.;}
 else if(id==21.){
   vec4 crust=texture2D(limestone,tuv*.052);
   float heat=clamp(crust.a*.51+.31*crust.b+.29*detail.g+.085*cos(t*4.+m.x),0.,1.);
   c=mix(vec3(.139,.074,.054),vec3(.937,.35,.046),smoothstep(.37,.61,heat));
   glow=.171+1.56*smoothstep(.49,.89,heat);
   patina=0.;
 }
 else if(id==9.) {
   float pulse=.7*texture2D(grain,m.xy*.059+vec2(0.,-t*1.81)).r+.3*detail.g;
   float f=clamp(m.y*.041+.51*(pulse-.5),0.,1.);
   c=mix(vec3(1.,.586,.129),vec3(.932,.132,.012),f);glow=3.12-1.49*f;patina=0.;
 }
 else if(id==10.) {
    vec3 flow=texture2D(grain,vec2(uv.x*1.65-t*.065,uv.y*3.+t*.12)).rgb;
    n=normalize(vec3((flow.x-.5)*.25,1.,(flow.b-.5)*.617));
    c=mix(c,vec3(.67,.89,.95),smoothstep(.60,.85,flow.g)*.44);
    rough=.237;
    patina*=.36;
 }else if(id==11.) {patina*=.24;rough=.63;}
 else if(id==14.) {glow=.55;patina*=.12;}
 // Read broad brush planes at play distance. Reserve fine contrast
 // for the metal trim, faces and the edge of the blade.
 if(id==0.)c=mix(c,c*vec3(.85,.96,1.12),.61-.31*n.y);
 if(id==12.)c=mix(c,c*vec3(1.21,.861,.86),.63);
 if(id==1.)c*=vec3(1.088,.945,.897);
 c*=max(.1,1.+patina*(id==13.?.43:.58));
 c*=c;
 float lit=min(shadow(n),actors(n));
 float nl=dot(n,sun);
 float diffuse=mix(sat(nl*.813+.187),smoothstep(-.145,.85,nl),.38);
 float hemi=n.y*.48+.52;
 vec3 ambient=mix(bounce,sky,hemi);
 float clouds=texture2D(grain,vec2((world.x-world.y*.51+world.z*.46)*.00097,(world.z+world.y*.37)*.00066)).r;
 float direct=.79+.28*smoothstep(.23,.64,clouds);
 vec3 radiance=ambient+sunlight*lit*diffuse*direct;
 if(id==11.||id==4.||id==20.)radiance+=sunlight*(.107+.28*max(-nl,0.))*lit;
 if(id==11.)radiance+=vec3(.227,.122,.094);
 // Sky wrap and a narrow warm kicker keep the moving contours readable
 // against both the sunlit road and the deep blue mountain shadow.
 if(scenery<.5){
   float wrap=sat(.44+.46*n.y+.2*dot(n,v));
   radiance+=vec3(.061,.086,.147)*wrap;
 }

 float rim=pow(1.-max(0.,dot(n,v)),3.);
 vec3 f0=mix(vec3(.036),c,metalness);
 vec3 glint=spec(n,sun,v,rough,f0)*sunlight*lit;
 if(metalness>0.) {
   vec3 reflected=reflect(-v,n);
   float stripe=1.-smoothstep(.0,.17+rough*.21,abs(reflected.y-.28+reflected.x*.25));
   float shine=smoothstep(.03,.14,reflected.y)*.68+.17+.87*stripe;

   glint+=mix(haze,sky,.45)*f0*(shine+1.2*pow(sat(dot(reflected,sun)),8.));
   // A polished cutting edge reflects the sky even on the shaded side.
   if(scenery<.5 && id==2.)glint+=vec3(.28,.36,.48)*smoothstep(.64,.89,c.b)*(1.-.5*dark);
 }
 vec3 bloom=vec3(0.);
 for(int i=0;i<8;i++){
    vec4 lamp=fires[i];
    vec3 delta=lamp.xyz-world;
    float d2=dot(delta,delta);
    float r=abs(lamp.w);
    if(d2>=r*r)continue;
    float q=d2/(r*r);
    vec3 l=delta*inversesqrt(d2+.00001);
    vec3 tint=lamp.w>0.?vec3(1.,.218,.035):vec3(.142,.78,1.);
    vec3 light=tint*(1.-q)*(1.-q)*(.128/(q+.057))*(.98+.04*sin(t*8.+lamp.x));
    radiance+=light*sat(dot(l,n)*.89+.131);
    if(metalness>.1||rough<.57)glint+=light*spec(n,l,v,rough,f0);
    bloom+=light*(.0013+.002*dark);
 }
 vec3 outC=c*(1.-metalness*.72)*radiance+glint + c*glow+bloom;
 outC+=rim*(.02+.041*dark)*vec3(.29,.55,1.)*(.18+hemi);
 if(scenery<.5 && (id==4.||id==11.||id==15.||id==19.||id==20.)){
   float kick=smoothstep(.38,.93,1.-sat(dot(v,n)))*smoothstep(-.36,.77,n.y+dot(n,sun)*.58);
   outC+=kick*mix(vec3(.153,.09,.043),vec3(.043,.127,.29),dark);
   outC+=c*(.137+.105*hemi);
 }
 if(id==10.){
    vec3 scatter=vec3(.0017,.068,.081);
    float glancing=pow(1.-sat(dot(n,v)),4.);
    vec3 sheen=haze*(.018+.41*glancing)*(.34+.66*lit);
    outC=c*vec3(.394,.864,1.027)*radiance+glint*.72+scatter*(.38+.53*lit)+sheen;
 }
 if(id==11.||id==4.)outC+=c*vec3(.12,.093,.059);
 if(id==5.||id==6.||(id>21.5&&id<28.5))outC+=c*sunlight*.141*lit;
 float range=dot(focus-world,eye);
 float air=clamp((range-45.)*falloff,0.,1.);
 float mist=clamp(fog*air*(.91+.09*brush.b)+.044*dark+.018,0.,.97);
 vec3 rgb=tone(outC);
 if(id==9.){
   // A hot inner core gives way to a thin orange edge on the outside.
   // Light from one flame must not clip its neighbour to white.
   float heat=smoothstep(.04,.63,c.g*1.79+.071*brush.r);
   rgb=mix(vec3(.995,.191,.013),vec3(1.,.659,.139),heat);
 }
 if(id==21.)rgb=mix(rgb,vec3(1.,.364,.063),smoothstep(.76,1.6,glow)*.58);
 gl_FragColor=vec4(mix(rgb,haze,mist),1.);
}`;

// Keep the high-overdraw vegetation path small. It still receives terrain
// shadows, projected light, atmospheric scattering and character cutouts.
export const canopy = /*glsl*/ `
varying vec3 world,N,base;
varying float kind;
varying vec4 lightSpace;
uniform vec3 sun,sky,bounce,sunlight,haze,eye,focus;
uniform sampler2D foliage;
uniform highp sampler2DShadow shade;
uniform float fog,falloff,dark;
uniform vec4 fires[8];
${masks}
void main(){
  float id=floor(kind+.5);
  vec4 sil=texture2D(foliage,branchUV(id,base.xy));
  if(sil.a<.273)discard;
  float blade=clamp(sil.r/max(.163,sil.a),0.,1.);
  vec3 colour=id==22.?vec3(.143,.343,.268):id==23.?vec3(.709,.819,.925):id==24.?vec3(.294,.484,.137):id==25.?vec3(.75,.319,.073):id==26.?vec3(.334,.503,.171):id==27.?vec3(.58,.469,.231):vec3(.527,.665,.747);
  float fade=smoothstep(.08,.76,base.g);
  vec3 c=colour*(base.b*(.957+blade*.69)*(.722+.425*fade));
  if(id==22.||id==24.||id==26.) c=mix(c*vec3(.64,.91,1.21),c*vec3(1.41,1.07,.845),fade*fade);
  vec3 n=normalize(N+vec3(.23*(sil.r-.5),.19+.31*blade,.0));
  vec3 q=lightSpace.xyz*.5+.5;
  float lit=texture(shade,vec3(q.xy,q.z-.00092));
  vec3 light=mix(bounce,sky,n.y*.49+.5)+sunlight*lit*max(.13,.19+dot(n,sun)*.84);
  for(int i=0;i<3;i++){
    vec4 lamp=fires[i]; vec3 a=lamp.xyz-world;
    float k=max(0.,1.-dot(a,a)/max(1.,lamp.w*lamp.w));
    light+=k*k*(lamp.w>0.?vec3(.65,.18,.03):vec3(.07,.3,.49));
  }
  vec3 radiance=c*c*(light+vec3(.073,.171,.207)*(.51+.49*fade));
  if(id==22.||id==24.) radiance+=vec3(.012,.03,.025)*fade*lit;
  vec3 rgb=sqrt(clamp((radiance*(2.51*radiance+.03))/(radiance*(2.43*radiance+.59)+.14),0.,1.));
  float mist=clamp(fog*clamp((dot(focus-world,eye)-45.)*falloff,0.,1.)+.044*dark+.018,0.,.97);
  gl_FragColor=vec4(mix(rgb,haze,mist),1.);
}`;

export const screenVertex = /*glsl*/ `
varying vec2 st;
void main() {st=uv;gl_Position=vec4(position.xy,0.,1.);}
`;
// A small, separable pyramid is enough for warm lanterns. Keep line work crisp.
export const blur = /*glsl*/ `
uniform sampler2D image;
uniform vec2 offset;
uniform bool bright;
uniform sampler2D depthMap,density;
uniform highp sampler2DShadow shade;
uniform mat4 viewToLight;
uniform vec4 clouds;
uniform float rayTime;
varying vec2 st;
float scatter(){
 float z=texture2D(depthMap,st).r;
 if(z>.993)return .13;
 vec3 q=(viewToLight*vec4(st*2.-1.,z*2.-1.,1.)).xyz*.5+.5;
 vec3 path=-viewToLight[2].xyz/9000.;
 vec2 dir=normalize(path.xy);
 // The height of the visible surface in camera space. Shorter rays
 // above high parapets keep distant sky separate from the lower haze.
 float height=clouds.y + clouds.z*(4199.-z*9000.);
 float span=mix(213.,143.,clouds.w);
 float dz=span/8.;
 // Interleaved steps break up banding at the edge of a long cast shadow.
 float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
 vec3 a=q+path*(jitter+.21)*dz;
 float sum=0.;
 for(int k=0;k<8;k++){
   sum+=texture(shade,a)*(.183-.016*float(k));
   a+=path*dz;
 }
 vec2 sun=(q.xy-.5)*clouds.x;
 float u=dot(sun,vec2(dir.y,-dir.x));
 vec2 uv=vec2(u*.00211,rayTime*.0063);
 vec3 bank=texture2D(density,uv).rgb;
 float strands=texture2D(density,uv*vec2(1.367,.61)+.265).b;
 float dust=mix(.11,1.,smoothstep(.378,.756,.63*bank.r+.37*strands));
 return dust*(.157+.843*sum*sum)*mix(1.,.38,smoothstep(103.,317.,height));
}
vec3 readTap(vec2 p) {
 vec3 c=texture2D(image,p).rgb;
 if (bright)c*=smoothstep(.74,.99,max(max(c.r,c.g),c.b))*.90+smoothstep(.71,.96,dot(c,vec3(.27,.62,.11)))*.34;
 return c;
}
void main(){
 vec2 d=offset;
 vec3 sum=readTap(st)*.23;
 sum+=(readTap(st+d*1.27)+readTap(st-d*1.27))*.28;
 sum+=(readTap(st+d*3.14)+readTap(st-d*3.14))*.105;
 float haze;
 if(bright)haze=scatter();
 else haze=texture2D(image,st).a*.54+(texture2D(image,st+d*.81).a+texture2D(image,st-d*.81).a)*.23;
 gl_FragColor=vec4(sum,haze);
}
`;
export const finish = /*glsl*/ `
uniform sampler2D image,glow,depthMap,grain,bodies,fighters;
uniform vec2 watch[2];
uniform vec2 delta;
uniform float time,night,portrait,film,veil,hurt,scale,upscale;
varying vec2 st;
// Orthographic horizon pairs cancel on a plane, including a tilted
// staircase or roof. Near contact with a step, one side remains open.
float horizon(vec2 dir,float z,float r){
 vec2 shift=dir*delta*scale*r;
 float a=(z-texture2D(depthMap,st+shift).x)*9000.;
 float b=(z-texture2D(depthMap,st-shift).x)*9000.;
 vec2 s=vec2(a,b);
 vec2 h=s*inversesqrt(s*s+vec2(r*r));
 h*=1.-smoothstep(vec2(19.),vec2(69.),abs(s));
 return max(.0,h.x+h.y-.087);
}
// Reconstruct only high-contrast edges. Smooth sub-pixel wires and blades
// along their tangent without washing gravel or the separate vector HUD.
float lum(vec3 c){return dot(c,vec3(.25,.63,.12));}
vec3 aa(vec3 c){
 vec2 q=delta*.662;
 float nw=lum(texture2D(image,st+vec2(-q.x,q.y)).rgb);
 float se=lum(texture2D(image,st+vec2(q.x,-q.y)).rgb);
 float ne=lum(texture2D(image,st+q).rgb);
 float sw=lum(texture2D(image,st-q).rgb);
 float light=lum(c),hi=max(light,max(max(nw,ne),max(sw,se))),lo=min(light,min(min(nw,ne),min(sw,se)));
 float amount=smoothstep(.043,.14,hi-lo);
 // Bring back the midtone contrast lost to bilinear upscaling, using the
 // existing four samples. Limit the luma change at bright silhouettes.
 float detail=light-.25*(nw+se+ne+sw);
 float lift=upscale*clamp(.46*detail,-.043,.043);
 if(amount<.021)return c+lift;
 vec2 line=vec2(nw+ne-sw-se,nw+sw-ne-se);
 line*=delta/(max(abs(line.x),abs(line.y))+.022);
 vec3 near=.5*(texture2D(image,st-line*.521).rgb+texture2D(image,st+line*.521).rgb);
 return mix(c,near,amount*.809)+lift;
}
void main(){
 vec3 c=aa(texture2D(image,st).rgb);
 vec3 bleed=texture2D(glow,st).rgb;
 vec2 p=st-.5;
 float z=texture2D(depthMap,st).x;
 vec2 a=vec2(.949,.316),b=vec2(-a.y,a.x),l=vec2(.463,.886),r=vec2(-l.y,l.x);
 float shade=(horizon(a,z,1.38)+horizon(b,z,1.38))*.078;
 shade+=(horizon(l,z,3.43)+horizon(r,z,3.43))*.097;
 shade+=(horizon(a,z,7.54)+horizon(b,z,7.54))*.084;
 shade+=(horizon(l,z,15.69)+horizon(r,z,15.69))*.051;
 c*=1.-min(shade,.54)*vec3(.97,.83,.65);
 if(portrait>.1){
   float dof=smoothstep(125.,430.,abs(z*9000.-4146.));
   vec2 radius=(.43+2.68*dof)*delta;
   vec3 blurred=2.*c;
   for(int i=0;i<9;i++){
     float alpha=float(i)*2.399963;
     vec2 h=vec2(cos(alpha),sin(alpha))*radius*(1.-float(i)*.065);
     blurred+=texture2D(image,st+h).rgb;
   }
   c=mix(c,blurred/11.,smoothstep(.0,.32,dof));
 }
 c+=bleed*(.061+.08*night)*(1.0-c*.63);
 float beams=texture2D(glow,st).a;
 float light=beams*(.14+.86*smoothstep(.16,.995,st.y));
 light*=.69+.61*smoothstep(.0,.56,st.x);
 light*=mix(1.26,.81,smoothstep(.04,.61,dot(c,vec3(.22,.57,.21))));
 c+=mix(vec3(.99,.844,.569),vec3(.871,.826,.768),night*.63)*light*(.189+portrait*.038)*(1.-night*.132);
 c=(c-.42)*vec3(1.033,1.016,1.009)+.42;
 // Low-amplitude advection through the same noise tile as the stone wear.
 // Compositing mist here avoids re-rasterising large transparent canvas gradients.
 if(veil>.01){
    vec2 drift=vec2(st.x*.63-time*.012,st.y*1.64+time*.006);
    float layer=texture2D(grain,drift).r*.62+texture2D(grain,drift*vec2(1.83,1.24)+time*.007).b*.38;
    float strength=veil*smoothstep(.31,.82,layer)*(.25+.75*smoothstep(.34,1.,st.y));
    c=mix(c,vec3(.57,.76,.86),strength);
 }
 c*=1.-(.212+portrait*.203)*smoothstep(.04,.48,dot(p,p));
 float behind=texture2D(bodies,st).r;
 float mask=smoothstep(6.,16.,(behind-z)*9000.)*step(behind,.975);
 if(mask>.01){
   // Only the exact pixels that hide a fighter become translucent. A tree
   // remains intact around the limbs. This also works for bridges and roofs.
   float r=min(length((st-watch[0])/delta),length((st-watch[1])/delta))/scale;
   float closeup=1.-smoothstep(48.,97.,r);
   vec2 w=delta*1.23;
   float farthest=max(max(texture2D(bodies,st+w).r,texture2D(bodies,st-w).r),
    max(texture2D(bodies,st+vec2(w.x,-w.y)).r,texture2D(bodies,st+vec2(-w.x,w.y)).r));
   float line=smoothstep(.06,.13,farthest-behind);
   vec3 reveal=texture2D(fighters,st).rgb;
   vec3 rim=mix(vec3(.718,.802,.95),vec3(1.,.776,.408),closeup);
   c=mix(c,mix(reveal,rim,line*.59),mask*(.533+.38*closeup));
 }
 c=mix(c,vec3(1.,.098,.065),hurt*.57*smoothstep(.06,.52,dot(p,p)));
 float value=dot(c,vec3(.242,.651,.107));
 c=mix(vec3(value),c,1.083);
 c+=mix(vec3(.024,.041,.092),vec3(.052,.023,.01),smoothstep(.15,.74,value))*(1.-c);
 c+=(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)*film;
 gl_FragColor=vec4(c,1.);
}`;
