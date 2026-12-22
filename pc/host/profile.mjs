import * as fs from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';

const file = 'progress.json';
const max = 8 * 1024 * 1024;
const digest = (text) => createHash('sha256').update(text).digest('hex');
const keyAllowed = (k) =>
  typeof k === 'string' && /^(pc|1876|odbrana|katun|junak)\.[a-zA-Z0-9_.:-]{1,82}$/.test(k);
function valid(k, v) {
  if (!keyAllowed(k) || typeof v !== 'string' || Buffer.byteLength(v) > max / 2) return false;
  try {
    JSON.parse(v);
    return true;
  } catch {
    return false;
  }
}
function validDoc(text, sku) {
  if (typeof text !== 'string' || Buffer.byteLength(text) > max) return null;
  try {
    const { sum, body } = JSON.parse(text);
    if (
      !body ||
      sum !== digest(JSON.stringify(body)) ||
      body.version !== 1 ||
      body.sku !== sku ||
      !Number.isSafeInteger(body.time) ||
      body.time < 0 ||
      typeof body.values !== 'object' ||
      !body.values
    )
      return null;
    const rows = Object.entries(body.values);
    if (rows.length > 80 || rows.some(([k, v]) => !valid(k, v))) return null;
    return body;
  } catch {
    return null;
  }
}
function pack(body) {
  return JSON.stringify({ body, sum: digest(JSON.stringify(body)) });
}
const read = (path, sku) => {
  try {
    if (!fs.existsSync(path) || fs.statSync(path).size > max) return null;
    return validDoc(fs.readFileSync(path, 'utf8'), sku);
  } catch {
    return null;
  }
};
function atomic(path, data) {
  const stage = path + '.staging';
  fs.writeFileSync(stage, data, { mode: 0o600, flush: true });
  fs.renameSync(stage, path);
}
export function cloudEnabled(client) {
  try {
    return !!(client?.cloud?.isEnabledForAccount() && client.cloud.isEnabledForApp());
  } catch {
    return false;
  }
}
// Full and demo AppIDs have distinct roots. A disconnected play session never
// reads another local Steam account's files. Backups are local only.
export function profile(root, sku, client, onIssue = () => {}) {
  fs.mkdirSync(root, { recursive: true });
  const path = join(root, file),
    backup = path + '.previous';
  const latest = read(path, sku),
    local = latest || read(backup, sku);
  let body = local ?? { version: 1, sku, values: {}, time: 0 };
  let recovered = !latest && !!local,
    dirty = recovered,
    online = cloudEnabled(client),
    sync = false;
  let diskTimer, cloudTimer;
  if (online) {
    try {
      const found = client.cloud.fileExists(file);
      const remote = found ? validDoc(client.cloud.readFile(file), sku) : null;
      // A corrupt remote record must never erase the last playable save.
      if (found && !remote) online = false;
      else if (remote && remote.time > body.time) {
        if (local) atomic(path + '.before-cloud', pack(local));
        body = remote;
        dirty = true;
      } else if (local && (!remote || remote.time < local.time)) sync = true;
    } catch {
      online = false;
    }
  }
  function disk() {
    clearTimeout(diskTimer);
    diskTimer = undefined;
    if (!dirty) return;
    try {
      const text = pack(body);
      if (Buffer.byteLength(text) > max) throw Error('Save size limit exceeded');
      const old = read(path, sku);
      if (old) atomic(backup, pack(old));
      atomic(path, text);
      dirty = false;
    } catch {
      onIssue('disk');
    }
  }
  function push() {
    clearTimeout(cloudTimer);
    cloudTimer = undefined;
    disk();
    if (!online || !sync || dirty || !cloudEnabled(client)) return;
    try {
      if (client.cloud.writeFile(file, pack(body))) sync = false;
      else onIssue('cloud');
    } catch {
      onIssue('cloud');
    }
  }
  function set(name, value) {
    if (!valid(name, value) || (!Object.hasOwn(body.values, name) && Object.keys(body.values).length >= 80))
      return false;
    if (body.values[name] === value) return true;
    const updated = { ...body.values, [name]: value };
    if (Buffer.byteLength(JSON.stringify(updated)) > max - 512) return false;
    body.values = updated;
    body.time = Math.max(Date.now(), body.time + 1);
    dirty = true;
    sync = true;
    if (!diskTimer)
      diskTimer = setTimeout(() => {
        diskTimer = undefined;
        disk();
      }, 180);
    if (online && !cloudTimer)
      cloudTimer = setTimeout(() => {
        cloudTimer = undefined;
        push();
      }, 20000);
    return true;
  }
  if (dirty) disk();
  return {
    boot: () => ({ mirror: { ...body.values }, cloud: online, recovery: recovered ? 'backup' : undefined }),
    set,
    flush: push,
    disk,
  };
}
