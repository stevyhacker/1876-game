import { readFile, writeFile } from 'node:fs/promises';
import { NtExecutable, NtExecutableResource, Data, Resource } from 'resedit';
import { PNG } from 'pngjs';

function ico(image) {
  const sizes = [16, 24, 32, 48, 64, 128, 256];
  const head = Buffer.alloc(6 + sizes.length * 16);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(sizes.length, 4);
  let data = [head],
    offset = head.length;
  for (const [i, size] of sizes.entries()) {
    const dst = new PNG({ width: size, height: size });
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const sum = [0, 0, 0, 0];
        const n = Math.min(12, Math.ceil(image.width / size));
        for (let j = 0; j < n; j++)
          for (let k = 0; k < n; k++) {
            const u = Math.floor(((x + (k + 0.5) / n) * image.width) / size);
            const v = Math.floor(((y + (j + 0.5) / n) * image.height) / size);
            const p = (v * image.width + u) * 4;
            for (let c = 0; c < 4; c++) sum[c] += image.data[p + c];
          }
        for (let c = 0; c < 4; c++) dst.data[(y * size + x) * 4 + c] = Math.round(sum[c] / (n * n));
      }
    const chunk = PNG.sync.write(dst);
    const p = 6 + i * 16;
    head[p] = head[p + 1] = size === 256 ? 0 : size;
    head.writeUInt16LE(1, p + 4);
    head.writeUInt16LE(32, p + 6);
    head.writeUInt32LE(chunk.length, p + 8);
    head.writeUInt32LE(offset, p + 12);
    data.push(chunk);
    offset += chunk.length;
  }
  return Buffer.concat(data);
}
export async function brand(executable, icon, info) {
  const pe = NtExecutable.from(await readFile(executable), { ignoreCert: true });
  const res = NtExecutableResource.from(pe);
  const forIcons = Data.IconFile.from(ico(PNG.sync.read(await readFile(icon)))).icons.map(
    (icon) => icon.data,
  );
  const groups = Resource.IconGroupEntry.fromEntries(res.entries);
  if (!groups.length) throw Error('No icon group');
  for (const group of groups)
    Resource.IconGroupEntry.replaceIconsForResource(res.entries, group.id, group.lang, forIcons);
  const version = Resource.VersionInfo.fromEntries(res.entries)[0];
  const [major, minor, patch] = info.version.split('.').map(Number);
  version.setFileVersion(major, minor, patch, 0, 1033);
  version.setProductVersion(major, minor, patch, 0, 1033);
  version.setStringValues(
    { lang: 1033, codepage: 1200 },
    {
      CompanyName: 'Stevan Bogosavljević',
      FileDescription: info.title,
      ProductName: info.title,
      OriginalFilename: info.exe + '.exe',
      InternalName: info.exe,
      LegalCopyright: '© 2026 Stevan Bogosavljević',
    },
  );
  version.outputToResourceEntries(res.entries);
  res.outputResource(pe);
  await writeFile(executable, Buffer.from(pe.generate()));
}
