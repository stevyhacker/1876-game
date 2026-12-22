import * as fs from 'node:fs';
import { join } from 'node:path';

export const terms = 'https://steamcommunity.com/sharedfiles/workshoplegalagreement';
const isId = (s) => typeof s === 'string' && /^[1-9]\d{0,19}$/.test(s) && BigInt(s) < 2n ** 64n;
const permissions = (client) => Boolean(client?.apps?.isSubscribed());
export function connect(load, ids, environment) {
  // The offline distribution cannot instantiate Steam. Configured packages
  // require their own AppID at launch rather than falling back to a test ID.
  if (
    !ids ||
    !Number.isSafeInteger(ids.app) ||
    ids.app <= 0 ||
    ids.app === 480 ||
    environment.SteamAppId !== String(ids.app)
  )
    return null;
  try {
    const binding = load(),
      api = binding.init(ids.app);
    if (!permissions(api) || api.utils.getAppId() !== ids.app) return null;
    const user = String(api.localplayer.getSteamId().steamId64);
    if (!isId(user)) return null;
    binding.electronEnableSteamOverlay();
    return { user, api };
  } catch {
    return null;
  }
}
export function unlock(api, awards, name) {
  try {
    return Boolean(
      api && awards.includes(name) && (api.achievement.isActivated(name) || api.achievement.activate(name)),
    );
  } catch {
    return false;
  }
}
export function installed(api, parse, size) {
  if (!api) return [];
  const out = [];
  let subscriptions;
  try {
    subscriptions = api.workshop.getSubscribedItems().slice(0, 250);
  } catch {
    return out;
  }
  for (const id of subscriptions) {
    try {
      const flags = api.workshop.state(id);
      if (!(flags & 4) || flags & (8 | 16 | 32)) continue;
      const dir = api.workshop.installInfo(id)?.folder;
      if (!dir || fs.lstatSync(dir).isSymbolicLink()) continue;
      const file = join(dir, 'map.json'),
        st = fs.lstatSync(file);
      if (!st.isFile() || st.isSymbolicLink() || st.size > size) continue;
      out.push({ id: String(id), map: parse(fs.readFileSync(file, 'utf8')) });
    } catch {
      /* Ignore incomplete, unreadable or obsolete subscriptions. */
    }
  }
  return out;
}
export async function share(api, appId, root, chart, image, previous) {
  if (!api || !Buffer.isBuffer(image) || image.length > 1024 * 1024) throw Error('Unavailable');
  if (previous !== undefined && !isId(previous)) throw Error('Invalid item');
  // Only the re-serialized map is under contentPath. Keep the thumbnail outside
  // that folder and never include saves, credentials or source files.
  const temp = fs.mkdtempSync(join(root, 'outgoing-'));
  try {
    const contentPath = join(temp, 'map'),
      previewPath = join(temp, 'preview.png');
    fs.mkdirSync(contentPath);
    fs.writeFileSync(join(contentPath, 'map.json'), JSON.stringify(chart));
    fs.writeFileSync(previewPath, image);
    const created = previous ? null : await api.workshop.createItem(appId);
    const id = previous ? BigInt(previous) : created?.itemId;
    if (!isId(String(id))) throw Error('Invalid Workshop response');
    let agreement = !!created?.needsToAcceptAgreement;
    try {
      const response = await api.workshop.updateItem(
        id,
        {
          title: chart.name,
          description: chart.roads.length + ' roads · ' + chart.waves.length + ' waves',
          changeNote: previous ? 'Revised map' : 'First edition',
          tags: ['Map'],
          contentPath,
          previewPath,
          visibility: 2,
        },
        appId,
      );
      agreement = agreement || !!response.needsToAcceptAgreement;
    } catch {
      // Creating the remote item succeeded. Preserve its ID so retrying
      // the same draft never creates a second Workshop entry.
      return { id: id.toString(), agreement, pending: true };
    }
    try {
      api.overlay.activateToWebPage('https://steamcommunity.com/sharedfiles/filedetails/?id=' + id);
    } catch {
      /* The overlay is optional. */
    }
    return { id: id.toString(), agreement };
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
  }
}
