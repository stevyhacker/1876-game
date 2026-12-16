import { panorama } from '../panorama.ts';

// Match the two printed landscapes used on the original games page.
const valley = document.querySelector<HTMLCanvasElement>('header canvas')!;
const c = valley.getContext('2d')!;
function paint() {
  const width = valley.clientWidth,
    height = valley.clientHeight;
  if (!width || !height) return;
  const narrow = width / height < 2.3;
  const h = narrow ? 650 : 440,
    w = Math.round((h * width) / height);
  const ratio = Math.min(devicePixelRatio, 2, 3400 / width);
  valley.width = Math.round(width * ratio);
  valley.height = Math.round(height * ratio);
  c.setTransform(valley.width / w, 0, 0, valley.height / h, 0, 0);
  panorama(c, w, h, narrow ? 'narrow' : 'wide');
}
paint();
new ResizeObserver(paint).observe(valley);
