import { Finish, seed } from '../../katun3d/src/geometry.ts';
import {
  BufferAttribute,
  Color,
  DataTexture,
  RedFormat,
  RepeatWrapping,
  LinearFilter,
  LinearMipmapLinearFilter,
  DoubleSide,
  Mesh,
  MeshLambertMaterial,
  MeshStandardMaterial,
  type Object3D,
} from 'three';

// Katun paints its own sRGB pigments and leaves hard normals for the
// fragment shader. Prepare the same sculptures for Three's lit materials.
const ramp = Float32Array.from({ length: 256 }, (_, n) => new Color().setRGB(n / 255, 0, 0, 'srgb').r);
export function prepare(parent: Object3D, cast = true) {
  parent.traverse((o) => {
    if (!(o instanceof Mesh)) return;
    const g = o.geometry;
    const c = g.getAttribute('pigment');
    if (!c || g.hasAttribute('color')) return;
    g.setAttribute(
      'color',
      new BufferAttribute(
        Float32Array.from(c.array, (v: number) => ramp[v]),
        3,
      ),
    );
    const normals = g.getAttribute('normal');
    g.deleteAttribute('normal');
    g.computeVertexNormals();
    const out = g.getAttribute('normal');
    for (let i = 0; i < out.count; i++) {
      const x = normals.getX(i),
        y = normals.getY(i),
        z = normals.getZ(i);
      if (x || y || z) out.setXYZ(i, x, y, z);
    }
    o.castShadow = cast;
    o.receiveShadow = true;
  });
}
export const paint = (roughness = 0.84) =>
  new MeshStandardMaterial({ vertexColors: true, side: DoubleSide, roughness });

// World-space grain stays anchored as the camera travels. Fine ochre
// striations and cool flecks also break up the large distant rock faces.
export function terrain(time: { value: number }) {
  const material = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
  // Sample tileable, mip-filtered grain instead of hashing 16 lattice
  // points per pixel. The finer flecks stop shimmering at race speed.
  const rng = seed(1876);
  const noise = new DataTexture(
    Uint8Array.from({ length: 256 * 256 }, () => rng() * 256),
    256,
    256,
    RedFormat,
  );
  noise.magFilter = LinearFilter;
  noise.minFilter = LinearMipmapLinearFilter;
  noise.generateMipmaps = true;
  noise.wrapS = noise.wrapT = RepeatWrapping;
  noise.needsUpdate = true;
  material.addEventListener('dispose', () => noise.dispose());
  material.onBeforeCompile = (shader) => {
    shader.uniforms.grainMap = { value: noise };
    shader.uniforms.breezeTime = time;
    shader.vertexShader =
      'varying vec3 pigmentPos; attribute float finishId; uniform float breezeTime;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        pigmentPos=position;
        if (finishId == ${Finish.needles}.0) {
          transformed.z += .052*sin(position.x*3.4+position.z+breezeTime*4.);
        } else if (finishId == ${Finish.fleece}.0) {
          transformed.y += .051*sin(position.x+position.z*2.7+breezeTime*5.);
          transformed.z += .046*cos(position.z*1.71+breezeTime*4.57);
        }
      `,
      );
    shader.fragmentShader =
      `
    varying vec3 pigmentPos;
    uniform sampler2D grainMap;
    float stain(vec2 p){return texture2D(grainMap,p/256.).r;}
    ` +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
      vec2 q=pigmentPos.xz+pigmentPos.y*vec2(.73,.45);
      float patina=.35*stain(q*.5)+.22*stain(q*vec2(5.,1.7))+.24*stain(q*11.)+.19*stain(q*39.);
      diffuseColor.rgb*=.54+.85*patina;
      diffuseColor.rgb+=vec3(.076,.03,.009)*smoothstep(.61,.76,patina);`,
      );
  };
  return material;
}
