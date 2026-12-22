import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
const [name = 'junak', w = 1240, h = 740, ...steps] = process.argv.slice(2);
await mkdir('proof', { recursive: true });
const browser = await chromium.launch({
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--disable-dev-shm-usage'],
});
try {
  const page = await browser.newPage({
    viewport: { width: +w, height: +h },
    locale: process.env.LOCALE || 'sr-Latn-ME',
  });
  page.on('pageerror', (e) => console.log(e.stack || e.message));
  page.on('console', (m) => {
    if (m.type() !== 'log') console.log(m.type(), m.text().slice(0, 1300));
  });
  page.setDefaultTimeout(25000);
  await page.goto(pathToFileURL('diorama/dist/' + name + '/index.html').href);
  if (await page.locator('#enable-3d').isVisible()) await page.locator('#enable-3d').click();
  await page.evaluate(() => document.fonts.ready);
  const shot = async (s) => {
    await page.waitForTimeout(320);
    await page.screenshot({ path: 'proof/' + s + '.jpg', type: 'jpeg', quality: 94 });
    console.log(
      s,
      await page.evaluate(() => [
        document.body.innerText.slice(0, 102),
        document.querySelector('.d-stage')?.width,
      ]),
    );
  };
  if (!steps.length) await shot(name);
  for (const s of steps) {
    if (s.startsWith('!')) await shot(s.slice(1));
    else if (s.startsWith('+')) await page.keyboard.down(s.slice(1));
    else if (s.startsWith('-')) await page.keyboard.up(s.slice(1));
    else if (s.startsWith('$')) await page.keyboard.press(s.slice(1));
    else if (s.startsWith('@')) await page.mouse.click(...s.slice(1).split(',').map(Number));
    else if (s.startsWith('.')) await page.locator(s).first().click();
    else if (!isNaN(+s)) await page.waitForTimeout(+s);
    else
      await page
        .locator('[data-pc="' + s + '"]')
        .first()
        .click();
  }
} finally {
  await browser.close();
}
