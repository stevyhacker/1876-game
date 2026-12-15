// Render the actual code-drawn poster on the remote browser runner.
// Normal releases just copy the approved, checked-in PNG.
import { execFileSync } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';

export async function render() {
  if (process.platform === 'darwin' && !process.env.CI) throw Error('Use the remote browser runner.');
  const chrome = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome' });
  try {
    const page = await chrome.newPage({
      viewport: { width: 1200, height: 630 },
      deviceScaleFactor: 1,
      reducedMotion: 'reduce',
    });
    await page.goto(new URL('dist/index.html', import.meta.url).href);
    await page.locator('#cover .mast h1[aria-label^=Odbrana]').waitFor();
    await page.addStyleTag({
      content: `
      #cover .tools,.start,nav,.motes,.footshade{display:none}
      #cover{--anchor:29%;--size:565px}
      .mast{top:31%}
      #app .grain{opacity:.036}
    `,
    });
    await page.evaluate(() => document.fonts.ready);
    const input = await page.screenshot();
    const png = execFileSync('pngquant', ['--speed', '1', '--nofs', '--strip', '160', '-'], { input });
    await mkdir('public', { recursive: true });
    await writeFile('public/odbrana.png', png);
    console.log('Open Graph · 1200×630 · ' + Math.ceil(png.length / 1024) + ' KiB');
  } finally {
    await chrome.close();
  }
}
