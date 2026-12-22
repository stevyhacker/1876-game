import { readFile, writeFile, mkdir, copyFile } from 'node:fs/promises';
import { join } from 'node:path';
import { all, edition, pc } from '../scripts/edition.mjs';

const id = (x) => Number.isSafeInteger(x) && x > 0 && x < 2 ** 32 && x !== 480;
// No credential, upload or SetLive support. Generate one preview descriptor
// per Windows SKU. Leave unassigned games null until real IDs are available.
export function validate(values, sku) {
  const info = edition(sku);
  if (!values || typeof values !== 'object' || Object.keys(values).some((k) => !all.includes(k)))
    throw Error('Invalid Steam ID file');
  const used = new Set();
  for (const key of all) {
    const row = values[key];
    if (row == null) continue;
    if (typeof row !== 'object' || Array.isArray(row)) throw Error('Invalid Steam ID row for ' + key);
    if (
      Object.keys(row).some(
        (k) =>
          k !== 'app' &&
          k !== 'depot' &&
          !(key === 'odbrana' && k === 'workshop' && typeof row.workshop === 'boolean'),
      )
    )
      throw Error('Unexpected Steam config field');
    if (row.app === null && row.depot === null) continue;
    if (!id(row.app) || !id(row.depot) || used.has(row.app) || used.has(row.depot) || row.app === row.depot)
      throw Error('Missing or conflicting app/depot for ' + key);
    used.add(row.app);
    used.add(row.depot);
  }
  if (!id(values[sku]?.app) || !id(values[info.game]?.app))
    throw Error('Missing Steam app / depot or parent ID for ' + sku);
  return {
    ...values[sku],
    parent: values[info.game].app,
    workshop: sku === 'odbrana' && values[sku].workshop === true,
  };
}
export async function settings(path, sku) {
  return validate(JSON.parse(await readFile(path, 'utf8')), sku);
}
export function descriptor(sku, ids) {
  const { version } = edition(sku);
  return `"AppBuild"
{
  "AppID" "${ids.app}"
  "Desc" "1876 ${sku} ${version} Windows x64 preview"
  "Preview" "1"
  "ContentRoot" "../content/${sku}"
  "BuildOutput" "../output/${sku}"
  "Depots"
  {
    "${ids.depot}"
    {
      "FileMapping"
      {
        "LocalPath" "*"
        "DepotPath" "."
        "Recursive" "1"
      }
      "FileExclusion" "steam_appid.txt"
      "FileExclusion" "*.pdb"
      "FileExclusion" "*.log"
    }
  }
}
`;
}
export async function stage(root, info, ids) {
  if (!all.includes(info.sku)) throw Error('Unknown depot target');
  const sdk = join(pc, 'node_modules', 'steamworks.js');
  const dest = join(root, 'content', info.sku);
  const resources = join(dest, 'resources');
  const sw = join(resources, 'steamworks'),
    native = join(sw, 'dist', 'win64');
  await mkdir(native, { recursive: true });
  for (const name of ['index.js', 'LICENSE', 'package.json']) await copyFile(join(sdk, name), join(sw, name));
  for (const name of ['steam_api64.dll', 'steamworksjs.win32-x64-msvc.node'])
    await copyFile(join(sdk, 'dist', 'win64', name), join(native, name));
  await copyFile(join(native, 'steam_api64.dll'), join(dest, 'steam_api64.dll'));

  const scripts = join(root, 'scripts');
  await mkdir(scripts, { recursive: true });
  await mkdir(join(root, 'output', info.sku), { recursive: true });
  await writeFile(join(scripts, info.sku + '.vdf'), descriptor(info.sku, ids));
}
