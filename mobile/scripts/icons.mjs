// Draw square icon masters directly from the same vector artwork as the covers.
import { createRequire } from 'node:module';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { crc32, deflateSync } from 'node:zlib';
import { sky, oval, pine, poly, sun } from '../../src/art/land.ts';
import { watchtower, ink, stroke } from '../../v2/src/stone.ts';
import { banner } from '../../src/art/banner.ts';
import { random } from '../../src/math.ts';
const { createCanvas, Path2D, loadImage } = createRequire(new URL('../../play/package.json', import.meta.url))(
  '@napi-rs/canvas',
);
globalThis.Path2D = Path2D;
process.chdir(fileURLToPath(new URL('../', import.meta.url)));
async function profile(c, path, box) {
  const svg = (await readFile(path, 'utf8')).replace(
    /viewBox="[^"]+"/,
    `width="1536" height="1536" viewBox="${box}"`,
  );
  const img = await loadImage(Buffer.from(svg));
  c.drawImage(img, 0, 0, 1024, 1024);
}
async function art(app, three) {
  const canvas = createCanvas(1024, 1024),
    c = canvas.getContext('2d'),
    r = random(1876);
  c.lineJoin = 'round';
  c.lineCap = 'round';
  sky(
    c,
    1024,
    1024,
    three ? (app === 'junak' ? ['#771526','#ea5435','#ffb22e'] : app === 'katun' ? ['#176383','#66c6cc','#ffdf8b'] : ['#203455','#6187ae','#ffb957']) : app === 'junak' ? ['#c6351e', '#ff9135', '#f15411'] : ['#e9a550', '#ffe9b8', '#ef9452'],
    195,
    0.54,
  );
  sun(c, 416, 485, 365, '#fff2bc', '#ffdf6187');
  for (let i = 0; i < 17; i++) {
    const x = i * 71,
      y = 370 + r() * 360;
    poly(c, '#836e61', [x - 409, 1030, x, y, x + 220, 1030]);
    poly(c, '#d4a26f', [x - 409, 1030, x, y, x - 64, y + 137, x - 22, y + 120, x - 183, 1030]);
  }
  for (let i = 0; i < 25; i++) pine(c, r() * 1220 - 100, 1070, r() * 370 + 160, '#22383d', r, '#476155');
  if (app === 'odbrana') {
    c.translate(442, 1309);
    c.scale(2.72, 2.72);
    stroke(c, ink, 8, [0, -312, 0, -451]);
    stroke(c, '#b97535', 3, [-2, -316, -2, -452]);
    oval(c, ink, 0, -451, 6, 6);
    oval(c, '#ffc85d', -2, -453, 3, 3);
    watchtower(c);
    banner(c, 4, -443, 182, 116, 1.34);
  } else if (app === 'katun') await profile(c, '../v6/src/planinka.svg', '24 -13 257 257');
  else await profile(c, '../src/art/warrior.svg', '34 -65 651 651');
  return canvas;
}
// Apple asset catalogs expect an opaque RGB app icon, even at the corners.
function rgb(canvas) {
  const width = canvas.width;
  const source = canvas.getContext('2d').getImageData(0, 0, width, width).data;
  const rows = Buffer.alloc(width * (1 + width * 3));
  let p = 0,
    k = 0;
  for (let y = 0; y < width; y++) {
    k++;
    for (let i = 0; i < width; i++) {
      rows[k++] = source[p++];
      rows[k++] = source[p++];
      rows[k++] = source[p++];
      if (source[p++] !== 255) throw Error('Unexpected transparency');
    }
  }
  function block(type, data) {
    const b = Buffer.alloc(12 + data.length);
    b.writeUInt32BE(data.length);
    b.write(type, 4);
    data.copy(b, 8);
    b.writeUInt32BE(crc32(b.subarray(4, -4)), b.length - 4);
    return b;
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width);
  header.writeUInt32BE(width, 4);
  header[8] = 8;
  header[9] = 2;
  return Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    block('IHDR', header),
    block('IDAT', deflateSync(rows, { level: 9 })),
    block('IEND', Buffer.alloc(0)),
  ]);
}
for (const id of ['odbrana', 'katun', 'junak']) {
  const three = process.argv.includes('--3d');
  const target = three ? id+'3d' : id;
  const large = await art(id, three);
  if (three) {
    const c = large.getContext('2d');
    c.save();
    const ribbon = c.createLinearGradient(600,615,890,900);
    ribbon.addColorStop(0,'#224855');
    ribbon.addColorStop(1,'#081923');
    c.translate(724,735);
    c.rotate(-0.12);
    c.lineWidth=22;
    c.fillStyle=ribbon;
    c.strokeStyle='#321d16';
    c.beginPath(); c.roundRect(-161,-100,322,200,48); c.fill(); c.stroke();
    c.lineWidth=11; c.strokeStyle='#ffdb87'; c.stroke();
    // Bevelled numeral and D, drawn as paths to avoid platform fonts.
    c.fillStyle='#ffde91';
    const mark=new Path2D('M-122 -56 Q-82 -82 -47 -63 Q-8 -40 -43 -4 Q-6 17 -28 50 Q-55 86 -126 57 L-115 25 Q-58 48 -62 20 Q-64 10 -98 13 L-98 -13 Q-59 -11 -64 -30 Q-69 -45 -112 -28Z M-6 -66 L50 -66 Q123 -66 123 0 Q123 66 50 66 L-6 66 Z M34 -34 V34 H48 Q82 34 82 0 Q82 -34 48 -34 Z');
    c.translate(0,7); c.fillStyle='#986038';c.fill(mark,'evenodd');
    c.translate(0,-7);c.fillStyle='#ffedbc';c.fill(mark,'evenodd');
    c.restore();
  }
  const small = createCanvas(512, 512);
  small.getContext('2d').drawImage(large, 0, 0, 512, 512);
  const catalog = 'ios/' + target + '.xcassets',
    ios = catalog + '/AppIcon.appiconset',
    android = 'android/app/src/' + target + '/res/drawable-nodpi';
  const info = { author: '1876', version: 1 };
  const contents = async (dir, o) =>
    writeFile(dir + '/Contents.json', JSON.stringify({ ...o, info }, null, 2) + '\n');
  for (const dir of [ios, android]) await mkdir(dir, { recursive: true });
  await contents(catalog, {});
  await contents(ios, {
    images: [{ filename: 'Icon.png', idiom: 'universal', platform: 'ios', size: '1024x1024' }],
  });
  await writeFile(ios + '/Icon.png', rgb(large));
  await writeFile(android + '/portrait.png', small.toBuffer('image/png'));
}
