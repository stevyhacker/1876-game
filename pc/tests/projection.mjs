import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { build } from 'esbuild';
import { settings } from '../scripts/edition.mjs';

// Use a known tiled field to check the rendered texels against the camera's
// input transform after resize, depth changes, shake and a change of level.
const opt = settings('junak');
const { outputFiles } = await build({
  ...opt,
  stdin: {
    contents: `import { projectLand } from './pc/junak/projection.ts';
    import { Camera } from './v5/src/camera.ts';
    import { floorOrigin } from './v5/src/basin.ts';
    Object.assign(window,{projectLand,Camera,floorOrigin});`,
    resolveDir: opt.absWorkingDir,
  },
  format: 'iife',
  loader: { '.svg': 'text' },
});
const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage();
  await page.addScriptTag({ content: outputFiles[0].text });
  const result = await page.evaluate(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    let gpu;
    // The test also works on a runner with only a software GL device.
    HTMLCanvasElement.prototype.getContext = function (type, options) {
      if (type === 'webgl2') {
        gpu = original.call(this, type, { ...options, failIfMajorPerformanceCaveat: false });
        return gpu;
      }
      return original.call(this, type, options);
    };
    const group = [];
    for (const [w, h, scale, x, y] of [
      [985, 591, 1.2, 344, -238],
      [1280, 800, 1.83, -356, -406],
      [1234, 752, 0.9, 500, 230],
    ]) {
      const floor = document.createElement('canvas');
      floor.width = 3400;
      floor.height = 2150;
      const g = floor.getContext('2d');
      for (let i = 0; i < 54; i++)
        for (let j = 0; j < 34; j++) {
          g.fillStyle = 'rgb(' + i * 4 + ',' + j * 7 + ',' + (group.length + 1) * 50 + ')';
          g.fillRect(i * 64, j * 64, 64, 64);
        }
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      document.body.append(canvas);
      const c = canvas.getContext('2d', { willReadFrequently: true });
      c.fillStyle = 'magenta';
      c.fillRect(0, 0, w, h);
      const b = Object.assign(new window.Camera(w, h), {
        floor,
        c,
        scale,
        x,
        y,
        focus: h * 0.529,
        depth: h * 1.42,
        shakeX: 2.8,
        shakeY: -1.42,
      });
      const cut = Math.max(0, b.point(0, -window.floorOrigin.y).y);
      if (!window.projectLand(b, cut)) return { error: gpu ? 'Could not draw terrain' : 'No test GL device' };
      let checked = 0;
      if (!canvas.previousElementSibling || canvas.previousElementSibling.id !== 'j-terrain')
        return { error: 'missing layer' };
      c.globalCompositeOperation = 'destination-over';
      c.drawImage(canvas.previousElementSibling, 0, 0);
      const image = c.getImageData(0, 0, w, h).data;
      for (let i = 2; i < w; i += 43)
        for (let j = 2; j < h; j += 29) {
          const actual = image.slice((j * w + i) * 4, (j * w + i) * 4 + 4);
          if (j < cut - 2) {
            if (actual[0] !== 255 || actual[2] !== 255) return { error: 'painted above horizon' };
            continue;
          }
          const q = b.pick(i + 0.5, j + 0.5),
            u = q.x + window.floorOrigin.x,
            v = q.y + window.floorOrigin.y;
          if (
            u < 2 ||
            v < 2 ||
            u > 3398 ||
            v > 2148 ||
            j < cut + 3 ||
            Math.abs((u % 64) - 32) > 24 ||
            Math.abs((v % 64) - 32) > 24
          )
            continue;
          const expected = [Math.floor(u / 64) * 4, Math.floor(v / 64) * 7, (group.length + 1) * 50, 255];
          if (expected.some((value, key) => Math.abs(actual[key] - value) > 1))
            return { error: 'camera mismatch', i, j, u, v, expected, actual: Array.from(actual) };
          checked++;
        }
      group.push(checked);
    }
    const loss = gpu.getExtension('WEBGL_lose_context');
    if (!loss) return { error: 'The test context cannot simulate a lost device' };
    loss.loseContext();
    if (!gpu.isContextLost() || window.projectLand({}, 0)) return { error: 'Expected Canvas fallback' };
    return { group };
  });
  if (result.error) throw Error(JSON.stringify(result));
  assert.ok(result.group.every((n) => n >= 120));
  console.log('Perspective floor aligned with the camera, resize and device loss passed.', result.group);
} finally {
  await browser.close();
}
