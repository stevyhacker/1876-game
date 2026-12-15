// Optional same-network play. Bind to one private IPv4 address and expose
// only the release bytes, never the source tree or the development server.
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { networkInterfaces } from 'node:os';
import { renderUnicodeCompact } from 'uqr';

const game = await readFile(new URL('../dist/index.html', import.meta.url));
const interfaces = Object.entries(networkInterfaces()).flatMap(([name, connections]) =>
  connections
    .filter(
      (c) => c.family === 'IPv4' && !c.internal && /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(c.address),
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
  if (req.url !== '/' && req.url !== '/index.html') return res.writeHead(404).end();
  if (!['GET', 'HEAD'].includes(req.method)) return res.writeHead(405, { Allow: 'GET, HEAD' }).end();
  res.writeHead(200, {
    'Content-Type': 'text/html; charset=utf-8',
    'Content-Length': game.length,
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(req.method === 'GET' ? game : undefined);
});
server.on('error', (err) => {
  console.error(
    err.code === 'EADDRINUSE' ? 'Port 1876 je zauzet. Zatvori prethodnu igru pa pokušaj ponovo.' : err.message,
  );
  process.exitCode = 1;
});
server.listen(1876, host, () => {
  const url = `http://${host}:1876/`;
  const qr = renderUnicodeCompact(url, { border: 4 });
  console.log('\nVučji do · 1876\nNa istoj Wi-Fi mreži skeniraj kod ili otvori ' + url + '\n');
  console.log(
    qr
      .split('\n')
      .map((line) => '\x1b[97;40m' + line + '\x1b[0m')
      .join('\n'),
  );
  console.log('\nPritisni Ctrl+C da zaustaviš dijeljenje igre.\n');
});
