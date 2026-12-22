import {
  DoubleSide,
  AdditiveBlending,
  NormalBlending,
  ShaderMaterial,
  InstancedBufferGeometry,
  InstancedBufferAttribute,
  DynamicDrawUsage,
  Float32BufferAttribute,
  Mesh,
} from 'three';

// One draw each for translucent ground decals, suspended dust and emissive sparks.
const vert = /*glsl*/ `
attribute vec4 center, extent, dye;
varying vec2 coord;
varying vec4 tint;
varying float inner;
void main(){
  coord=position.xy;
  inner=extent.w;
  float s=sin(extent.z), c=cos(extent.z);
  vec2 offset=mat2(c,s,-s,c)*(coord*extent.xy);
  vec4 pos=modelViewMatrix*vec4(center.xyz,1.);
  if(center.w==1.)pos+=viewMatrix*vec4(offset.x,0.,offset.y,0.);
  else pos.xy+=offset;
  gl_Position=projectionMatrix*pos;
  tint=dye;
}`;
const frag = /*glsl*/ `
varying vec2 coord;
varying vec4 tint;
varying float inner;
void main(){
  float r=dot(coord,coord);
  if(r>1.)discard;
  float strength;
  if(inner<0.)strength=pow(max(0.,1.-r),-inner);
  else if(inner>.0)strength=smoothstep(inner-.05,inner+.05,r)*(1.-smoothstep(.925,1.,r));
  else strength=1.-smoothstep(.64,1.,r);
  gl_FragColor=vec4(tint.rgb,tint.a*strength);
}
`;
const attribute = (n: number) =>
  new InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(DynamicDrawUsage);
export class Plumes {
  readonly mesh: Mesh<InstancedBufferGeometry, ShaderMaterial>;
  private centers = attribute(4096);
  private extents = attribute(4096);
  private dyes = attribute(4096);
  number = 0;
  constructor(hot = false, order = 1) {
    const g = new InstancedBufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    g.setAttribute('center', this.centers);
    g.setAttribute('extent', this.extents);
    g.setAttribute('dye', this.dyes);
    g.setIndex([0, 1, 2, 0, 2, 3]);
    g.instanceCount = 0;
    this.mesh = new Mesh(
      g,
      new ShaderMaterial({
        vertexShader: vert,
        fragmentShader: frag,
        transparent: true,
        depthWrite: false,
        side: DoubleSide,
        forceSinglePass: true,
        blending: hot ? AdditiveBlending : NormalBlending,
      }),
    );
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = order;
  }
  add(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    col: number,
    opacity: number,
    f = -2.2,
    a = 0,
    flat = false,
  ) {
    if (this.number >= 4096 || opacity <= 0 || w <= 0 || h <= 0) return;
    const i = this.number++;
    this.centers.setXYZW(i, x, y, z, flat ? 1 : 0);
    this.extents.setXYZW(i, w, h, a, f);
    this.dyes.setXYZW(i, (col >> 16) / 255, ((col >> 8) & 255) / 255, (col & 255) / 255, opacity);
  }
  draw() {
    this.mesh.geometry.instanceCount = this.number;
    this.mesh.visible = this.number > 0;
    for (const a of [this.centers, this.extents, this.dyes]) {
      a.clearUpdateRanges();
      a.addUpdateRange(0, this.number * 4);
      a.needsUpdate = true;
    }
  }
  dispose() {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
