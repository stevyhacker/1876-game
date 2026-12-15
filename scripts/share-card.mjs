// Render the actual seeded cover at social preview size on the remote runner.
// The checked-in PNG keeps normal builds independent of Chrome and pngquant.
import { execFileSync } from 'node:child_process';
import { writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';

export async function renderCard(path) {
  if (process.platform === 'darwin' && !process.env.CI) throw Error('Use the remote browser runner.');
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    const page = await browser.newPage({
      viewport: { width: 1200, height: 630 },
      reducedMotion: 'reduce',
      deviceScaleFactor: 1,
    });
    await page.goto(new URL('../dist/index.html', import.meta.url).href);
    await page.locator('.portrait svg').waitFor();
    await page.addStyleTag({
      content: `
        .tools, .start, nav, .footshade { display: none; }
        #cover { --anchor: 30%; --size: 548px; }
        .mast { top: 33%; }
        .grain { opacity: .04; }
      `,
    });
    await page.evaluate(() => document.fonts.ready);
    const input = await page.screenshot();
    const png = execFileSync('pngquant', ['--speed', '1', '--nofs', '--strip', '128', '-'], { input });
    await writeFile(path, png);
  } finally {
    await browser.close();
  }
}
