// Private development service. No account, client IP, analytics identifier or
// raw input recording is kept. The game independently opts into each feature.
import { createServer } from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { createHash, randomBytes } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { Front, trial } from '../odbrana/front.ts';
import { weekAt } from '../odbrana/campaign.ts';

const hash = (input) => createHash('sha256').update(input).digest('hex');
const events = new Set(['open', 'play', 'return1', 'return7', 'win', 'fail', 'again', 'finish', 'minutes']);
const apps = new Set(['odbrana', 'katun', 'junak']);
const validKey = (s) => typeof s === 'string' && /^[0-9a-f]{64}$/.test(s);
const named = (code) =>
  ['Soko', 'Javor', 'Orao', 'Vuk', 'Bor', 'Srna', 'Ris', 'Vidra'][parseInt(code[0], 16) % 8] +
  ' · ' +
  code.slice(1, 7).toUpperCase();
const fields = (body, allowed) =>
  body &&
  typeof body === 'object' &&
  !Array.isArray(body) &&
  Object.keys(body).every((k) => allowed.includes(k));
export function privateServer({
  file = ':memory:',
  clock = Date.now,
  origins = ['https://appassets.androidplatform.net', 'null', 'file://'],
} = {}) {
  const db = new DatabaseSync(file);
  db.exec(`PRAGMA journal_mode = WAL;
 CREATE TABLE IF NOT EXISTS usage(day TEXT, app TEXT, event TEXT, total INTEGER NOT NULL, PRIMARY KEY(day,app,event));
 CREATE TABLE IF NOT EXISTS weekly(week INTEGER, player TEXT, alias TEXT, score INTEGER, proof TEXT, PRIMARY KEY(week,player), UNIQUE(week,proof));
 CREATE INDEX IF NOT EXISTS ranked ON weekly(week,score DESC);`);
  const increment = db.prepare(`INSERT INTO usage VALUES (?,?,?,1)
  ON CONFLICT(day,app,event) DO UPDATE SET total=total+1`);
  const best = db.prepare(`INSERT INTO weekly VALUES (?,?,?,?,?)
  ON CONFLICT(week,player) DO UPDATE SET score=excluded.score,proof=excluded.proof WHERE weekly.score < excluded.score
  ON CONFLICT(week,proof) DO NOTHING`);
  const owner = db.prepare('SELECT player FROM weekly WHERE week=? AND proof=?');
  const top = db.prepare('SELECT alias, score FROM weekly WHERE week=? ORDER BY score DESC,alias LIMIT 20');
  const prune = db.prepare('DELETE FROM weekly WHERE week < ?');
  let previous = '',
    processed = 0;
  function rank(body, week) {
    if (!fields(body, ['player', 'replay']) || (body.player != null && !validKey(body.player)))
      throw Error('invalid');
    const tape = body.replay;
    const canonical = trial(week);
    if (
      !fields(tape, ['config', 'moves', 'at', 'version']) ||
      !isDeepStrictEqual(tape.config, canonical) ||
      tape.at > 60 * 500
    )
      throw Error('invalid');
    const f = Front.replay({ ...tape, config: canonical });
    if (f.mode !== 'won') throw Error('invalid');
    const player = body.player ?? randomBytes(32).toString('hex');
    // Rotate public aliases and database keys at the weekly boundary.
    const id = hash(week + ':' + player),
      alias = named(id);
    const proof = hash(JSON.stringify(f.moves));
    const existing = owner.get(week, proof);
    if (existing && existing.player !== id) throw Error('duplicate');
    best.run(week, id, alias, f.score, proof);
    return { alias, player };
  }
  const server = createServer({ requestTimeout: 10000 }, async (req, res) => {
    const now = clock(),
      week = weekAt(now),
      day = new Date(now).toISOString().slice(0, 10);
    const send = (status, body = {}) => {
      res.writeHead(status, {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
      });
      res.end(JSON.stringify(body));
    };
    const origin = req.headers.origin;
    if (origin) {
      if (!origins.includes(origin)) return send(403);
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
      res.setHeader('Access-Control-Allow-Methods', 'POST, GET, OPTIONS');
      res.setHeader('Vary', 'Origin');
    }
    if (req.method === 'OPTIONS') return send(204);
    const scores = req.url === '/v1/scores',
      metrics = req.url === '/v1/usage';
    if (!scores && !metrics) return send(404);
    if (previous !== day) {
      prune.run(week - 1);
      previous = day;
    }
    if (req.method === 'GET' && scores) return send(200, { week, scores: top.all(week) });
    if (req.method !== 'POST') return send(405);
    if (req.headers['content-type']?.split(';')[0] !== 'application/json') return send(415);
    const limit = metrics ? 160 : 65536;
    if (Number(req.headers['content-length']) > limit) return send(413);
    try {
      const chunks = [];
      let size = 0;
      for await (const chunk of req) {
        size += chunk.length;
        if (size > limit) return send(413);
        chunks.push(chunk);
      }
      const body = JSON.parse(Buffer.concat(chunks).toString());
      if (metrics) {
        if (
          !fields(body, ['app', 'event', 'value']) ||
          !apps.has(body.app) ||
          !events.has(body.event) ||
          body.value !== 1
        )
          return send(400);
        increment.run(day, body.app, body.event);
        return send(204);
      }
      // Bound expensive simulations independently of anonymous client identity.
      if (processed > now + 15000) return send(429);
      processed = Math.max(processed, now) + 500;
      const result = rank(body, week);
      return send(200, { ...result, week, scores: top.all(week) });
    } catch (error) {
      return send(error.message === 'duplicate' ? 409 : 400);
    }
  });
  server.on('close', () => db.close());
  return {
    server,
    summary: () => db.prepare('SELECT day, app, event, total FROM usage ORDER BY day,app,event').all(),
  };
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const dir = fileURLToPath(new URL('../../.artifacts/mobile/private/', import.meta.url));
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const { server, summary } = privateServer({ file: dir + 'game.sqlite' });
  if (process.argv.includes('--report')) console.table(summary());
  else
    server.listen(18761, '127.0.0.1', () => console.log('Game test API listening on http://127.0.0.1:18761'));
}
