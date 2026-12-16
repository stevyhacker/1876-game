// Optional same-network play. Bind to one private IPv4 address and expose
// only the release bytes, never the source tree or the development server.
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { networkInterfaces } from 'node:os';
import { renderUnicodeCompact } from 'uqr';
import { editions } from '../play/editions.mjs';

const collection = process.argv.includes('--collection');
const directory = new URL(collection ? '../play/offline/dist/' : '../dist/', import.meta.url);
const names = ['index.html'];
if (collection) for (const { slug } of editions) names.push(slug + '.html', slug + '.png');
// Restrict the server to the known, built pages and their artwork. All lookups are in memory.
const files = new Map(
  await Promise.all(
    names.map(async (name) => [
      '/' + name,
      {
        bytes: await readFile(new URL(name, directory)),
        type: name.endsWith('.png') ? 'image/png' : 'text/html; charset=utf-8',
      },
    ]),
  ),
);
files.set('/', files.get('/index.html'));
const interfaces = Object.entries(networkInterfaces()).flatMap(([name, connections]) =>
  connections
    .filter(
      (c) =>
        c.family === 'IPv4' && !c.internal && /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(c.address),
    )
    .map((c) => ({ name, address: c.address })),
);
const wifi = interfaces.find(({ name }) => /^(en|wl|wi-fi|ethernet)/i.test(name));
const host = process.env.PHONE_HOST ?? wifi?.address ?? interfaces[0]?.address;
if (host !== '127.0.0.1' && !interfaces.some((i) => i.address === host)) {
  console.error('Poveži računar i telefon na istu privatnu Wi-Fi mrežu i pokušaj ponovo.');
  process.exit(1);
}

const server = createServer((req, res) => {
  const file = files.get(req.url);
  if (!file) return res.writeHead(404).end();
  if (!['GET', 'HEAD'].includes(req.method)) return res.writeHead(405, { Allow: 'GET, HEAD' }).end();
  res.writeHead(200, {
    'Content-Type': file.type,
    'Content-Length': file.bytes.length,
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(req.method === 'GET' ? file.bytes : undefined);
});
server.on('error', (err) => {
  console.error(
    err.code === 'EADDRINUSE'
      ? 'Port 1876 je zauzet. Zatvori prethodnu igru pa pokušaj ponovo.'
      : err.message,
  );
  process.exitCode = 1;
});
server.listen(1876, host, () => {
  const url = `http://${host}:1876/`;
  const qr = renderUnicodeCompact(url, { border: 4 });
  const title = collection ? 'Crna Gora · 1876 · Zbirka igara' : 'Vučji do · 1876';
  console.log('\n' + title + '\nNa istoj Wi-Fi mreži skeniraj kod ili otvori ' + url + '\n');
  console.log(
    qr
      .split('\n')
      .map((line) => '\x1b[97;40m' + line + '\x1b[0m')
      .join('\n'),
  );
  console.log('\nPritisni Ctrl+C da zaustaviš dijeljenje igre.\n');
});
