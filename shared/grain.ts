import { surface } from '../src/art/land.ts';
import { random } from '../src/math.ts';

// For moving fields, encode light and dark paper fibres as their own alpha
// tile. Compositing it needs no backdrop readback or per-frame blend filter.
export function fieldPaper(app: HTMLElement) {
  const r = random(1876),
    size = 272,
    c = surface(size, size);
  const im = c.createImageData(size, size);
  for (let j = 0; j < im.data.length; j += 4) {
    const noise = (r() + r() + r()) / 3 - 0.5;
    const white = noise > 0;
    im.data[j] = white ? 255 : 31;
    im.data[j + 1] = white ? 249 : 19;
    im.data[j + 2] = white ? 220 : 17;
    im.data[j + 3] = Math.round(Math.abs(noise) * 79);
  }
  c.putImageData(im, 0, 0);
  for (let i = 0; i < 390; i++) {
    c.strokeStyle = r() < 0.5 ? '#ffebcc27' : '#3c29191a';
    const x = r() * size,
      y = r() * size;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + 1 + r() ** 6 * 13, y - 2 * r());
    c.lineWidth = 0.75;
    c.stroke();
  }
  app.style.setProperty('--field-paper', 'url(' + c.canvas.toDataURL() + ')');
}
