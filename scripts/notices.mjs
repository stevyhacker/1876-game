import { readFile } from 'node:fs/promises';

// Embed the notices in the offline file so they travel with downloaded copies.
export async function notices() {
  const files = [
    'LICENSE',
    'node_modules/@fontsource-variable/vollkorn/LICENSE',
    'node_modules/@fontsource-variable/source-sans-3/LICENSE',
  ];
  const [game, ...fonts] = await Promise.all(
    files.map((path) => readFile(new URL('../' + path, import.meta.url), 'utf8')),
  );
  const notice = (id, content) =>
    '<script type="text/plain" id="' + id + '">\n' + content.replace(/<\/script/gi, '<\\/script') + '</script>\n';
  return notice('game-license', game) + notice('font-licenses', fonts.join('\n'));
}
