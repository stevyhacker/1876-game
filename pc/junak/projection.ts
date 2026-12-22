import { floorOrigin, type Basin } from '../../v5/src/basin.ts';

// One texture and one triangle. The inverse below matches Camera.pick down
// to the subpixel offset of a dash, with no steps between bands of ground.
const vertex = `#version 300 es
out vec2 screen;
void main() {
  vec2 p = vec2(gl_VertexID == 1 ? 2. : 0., gl_VertexID == 2 ? 2. : 0.);
  screen = vec2(p.x, 1. - p.y);
  gl_Position = vec4(2. * p - 1., 0., 1.);
}`;
const fragment = `#version 300 es
precision highp float;
in vec2 screen;
uniform vec4 view;
uniform vec4 eye;
uniform sampler2D field;
out vec4 colour;
void main() {
  vec2 v = screen * view.xy - view.zw;
  float z = max(.18, 1. + v.y / eye.w);
  vec2 world = eye.xy + v * vec2(1., 1. / .677) / (z * eye.z);
  vec2 uv = world / vec2(textureSize(field, 0));
  colour = texture(field, uv);
  if (any(lessThan(uv, vec2(0.))) || any(greaterThan(uv, vec2(1.))))
    colour = vec4(.145, .169, .149, 1.);
}`;

function prepare() {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', {
    alpha: false,
    depth: false,
    stencil: false,
    antialias: false,
    failIfMajorPerformanceCaveat: true,
  });
  if (!gl || gl.getParameter(gl.MAX_TEXTURE_SIZE) < 4096) return null;
  const program = gl.createProgram();
  if (!program) return null;
  for (const [type, src] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, src);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  const view = gl.getUniformLocation(program, 'view'),
    eye = gl.getUniformLocation(program, 'eye');
  const texture = gl.createTexture();
  if (!texture || !view || !eye) return null;
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  let source: HTMLCanvasElement | undefined;
  return (b: Basin, cut: number) => {
    if (gl.isContextLost()) {
      canvas.remove();
      return false;
    }
    const { c, floor, w, h } = b;
    if (source !== floor) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, floor);
      gl.generateMipmap(gl.TEXTURE_2D);
      if (gl.getError() !== gl.NO_ERROR) throw new Error('Ground texture unavailable');
      source = floor;
    }
    if (canvas.width !== c.canvas.width || canvas.height !== c.canvas.height) {
      canvas.width = c.canvas.width;
      canvas.height = c.canvas.height;
      gl.viewport(0, 0, canvas.width, canvas.height);
    }
    gl.uniform4f(view, w, h, w / 2 + b.shakeX, b.focus + b.shakeY);
    gl.uniform4f(eye, floorOrigin.x + b.x, floorOrigin.y + b.y, b.scale, b.depth);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    const top = Math.max(0, cut);
    if (!c.canvas.parentNode) return false;
    // Stack the two native surfaces. Reading a GL framebuffer back into
    // the 2D canvas every frame would introduce a GPU synchronization point.
    if (canvas.nextElementSibling !== c.canvas) {
      canvas.id = 'j-terrain';
      c.canvas.before(canvas);
    }
    if (top < h) c.clearRect(0, top, w, h - top);
    return true;
  };
}

// Stay on the original Canvas sampler on unsupported or software devices,
// or if a context is lost. Reuse the GPU resources across levels and resizes.
let projector: ReturnType<typeof prepare> | undefined;
export function projectLand(b: Basin, cut: number) {
  try {
    if (projector === undefined) projector = prepare();
    return projector?.(b, cut) ?? false;
  } catch {
    projector = null;
    return false;
  }
}
