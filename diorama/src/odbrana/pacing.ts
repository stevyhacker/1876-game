import { softwareWebGL, surface } from '../device.ts';

// SwiftShader can accept a long queue of expensive frames before the compositor
// slows rAF. A non-blocking fence keeps controls live while the last frame draws.
// A remount (cover, stage or rotation) must always paint its first frame.
let software: boolean | undefined;
let fence: WebGLSync | null = null;
let owner: object | undefined;
surface.addEventListener('webglcontextlost', () => {
  fence = null;
  software = undefined;
  owner = undefined;
});
export function ready(scene: object, force = false) {
  if (software === false) return true;
  const gl = surface.getContext('webgl2');
  if (!gl || gl.isContextLost()) return false;
  software ??= softwareWebGL(gl);
  if (!software) return true;
  if (fence) {
    if (!force && owner === scene && gl.clientWaitSync(fence, 0, 0) === gl.TIMEOUT_EXPIRED) return false;
    gl.deleteSync(fence);
    fence = null;
  }
  owner = scene;
  return true;
}
export function submitted() {
  if (!software) return;
  const gl = surface.getContext('webgl2')!;
  fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  gl.flush();
}
