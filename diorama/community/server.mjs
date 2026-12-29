// Opt-in private development host. The standalone HTML never contacts a server.
import { createServer } from 'node:http';
import { randomUUID, createHash } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { gameRules } from './rules.mjs';

export async function community(file = ':memory:') {
  const { callsign, verify, parseChart, weekAt, rules } = await gameRules();
  const html = (await readFile(new URL('../dist/odbrana/index.html', import.meta.url), 'utf8'))
    .replace('connect-src data: blob:', "connect-src 'self' data: blob:")
    .replace('</head>', '<meta name="odbrana-community" content="1"></head>');
  const db = new DatabaseSync(file);
  db.exec(`
    CREATE TABLE IF NOT EXISTS scores(
      week INTEGER, rules TEXT, player TEXT, name TEXT, score INTEGER, won INTEGER, at INTEGER,
      PRIMARY KEY (week,rules,player));
    CREATE TABLE IF NOT EXISTS charts(
      id TEXT PRIMARY KEY, name TEXT, chart TEXT);
  `);
  const scores = db.prepare(
    'SELECT name,score,won,at FROM scores WHERE week=? AND rules=? ORDER BY won DESC,score DESC,at,name LIMIT 20',
  );
  const maps = db.prepare('SELECT name,chart FROM charts ORDER BY rowid DESC LIMIT 24');
  const add = db.prepare('INSERT OR IGNORE INTO charts VALUES(?,?,?)');
  const update = db.prepare(`
    INSERT INTO scores VALUES(?,?,?,?,?,?,?)
    ON CONFLICT(week,rules,player) DO UPDATE SET
      name=excluded.name,score=excluded.score,won=excluded.won,at=excluded.at
    WHERE (excluded.won,excluded.score,-excluded.at) > (scores.won,scores.score,-scores.at)`);
  const server = createServer(async (req, res) => {
    const answer = (status, value) => {
      res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(value));
    };
    const address = '127.0.0.1:' + server.address().port;
    if (req.headers.host !== address) return answer(403, {});
    if (req.method === 'GET' && req.url === '/') {
      res.writeHead(200, { 'Content-Type': 'text/html;charset=utf-8', 'Cache-Control': 'no-store' });
      return res.end(html);
    }
    if (!['/community/maps', '/community/scores'].includes(req.url)) return answer(404, {});
    const board = req.url.endsWith('scores');
    if (req.method === 'GET')
      return answer(
        200,
        board
          ? scores.all(weekAt(), rules).map((row) => ({ ...row, won: !!row.won }))
          : maps.all().map((row) => ({ ...row, chart: JSON.parse(row.chart) })),
      );
    if (
      req.method !== 'POST' ||
      req.headers.origin !== 'http://' + address ||
      req.headers['content-type'] !== 'application/json'
    )
      return answer(403, {});
    try {
      let size = 0;
      const chunks = [];
      for await (const chunk of req) {
        if ((size += chunk.length) > 75000) return answer(413, {});
        chunks.push(chunk);
      }
      const { name, data } = JSON.parse(Buffer.concat(chunks).toString());
      if (!callsign(name)) throw Error('Bad alias');
      if (board) {
        const week = weekAt();
        const { score, won, at } = verify(name, data, week);
        const known = /(?:^|; *)valley=([a-f0-9-]{36})(?:;|$)/.exec(req.headers.cookie ?? '')?.[1];
        const player = known || randomUUID();
        if (!known)
          res.setHeader(
            'Set-Cookie',
            'valley=' + player + '; HttpOnly; Path=/community; SameSite=Strict; Max-Age=604800',
          );
        update.run(week, rules, player, name, score, Number(won), at);
      } else {
        const chart = JSON.stringify(parseChart(JSON.stringify(data)));
        const key = createHash('sha256').update(chart).digest('hex');
        add.run(key, name, chart);
      }
      return answer(200, { ok: true });
    } catch {
      return answer(400, { error: 'Invalid submission' });
    }
  });
  server.once('close', () => db.close());
  return server;
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const server = await community(process.env.ODBRANA_DB || ':memory:');
  server.listen(Number(process.env.PORT || 1876), '127.0.0.1', () => {
    console.log('Private Odbrana preview at http://127.0.0.1:' + server.address().port + '/');
  });
}
