// Drive a real window through common game aspect ratios and the minimum
// supported content area. Anything in a scroll pane must still be reachable.
import { start } from './ui.mjs';
import assert from 'node:assert/strict';
const sizes = [
  [960, 590, 'sr-Latn-ME'],
  [960, 590, 'en-US'],
  [1280, 800, 'en-US'],
  [2560, 1080, 'en-US'],
  [1152, 864, 'sr-Latn-ME'],
];
const cases = process.argv.slice(2),
  failures = [];
for (const sku of cases.length ? cases : ['odbrana', 'katun', 'junak']) {
  for (const [width, height, locale] of sizes) {
    const { page, click, by, press, end } = await start(sku, { width, height, locale, target: 'layouts' });
    const id = sku + '-' + width + '-' + locale.split('-')[0];
    async function inspect(view) {
      await page.mouse.move(width - 5, height - 5);
      await page.waitForTimeout(420);
      await page.screenshot({ path: '.artifacts/layouts/' + id + '-' + view + '.jpg', quality: 90 });
      const defects = await page.evaluate(() => {
        const root = document.querySelector('dialog[open]') || document;
        const checks = [];
        for (const el of root.querySelectorAll('button[data-pc],h2,h3,.p-kicker')) {
          const box = el.getBoundingClientRect();
          if (
            !el.offsetWidth ||
            !el.offsetHeight ||
            !el.checkVisibility({ visibilityProperty: true, opacityProperty: true })
          )
            continue;
          const key = el.dataset.pc || el.textContent.trim().slice(0, 28);
          let scroll = false;
          for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
            const s = getComputedStyle(p);
            if (['scroll', 'auto'].includes(s.overflowY) && p.scrollHeight > p.clientHeight + 1)
              scroll = true;
            if (['scroll', 'auto'].includes(s.overflowX) && p.scrollWidth > p.clientWidth + 1) scroll = true;
          }
          const dynamic = /^(pad|pin|plot|site):/.test(key);
          if (
            !dynamic &&
            !scroll &&
            (box.left < -3 || box.top < -3 || box.right > innerWidth + 3 || box.bottom > innerHeight + 3)
          )
            checks.push([key, 'outside']);
          if (
            !el.classList.contains('o-marker') &&
            el.scrollWidth > el.clientWidth + 5 &&
            el.innerText.trim() &&
            !el.querySelector('svg:not(.icon),canvas') &&
            !dynamic
          )
            checks.push([key, 'text', el.scrollWidth - el.clientWidth]);
          if (
            el.disabled ||
            scroll ||
            dynamic ||
            !el.dataset.pc ||
            getComputedStyle(el).pointerEvents === 'none'
          )
            continue;
          const mid = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
          if (!el.contains(mid))
            checks.push([key, 'covered', mid?.dataset.pc || mid?.className?.toString()?.slice(0, 32)]);
        }
        return checks;
      });
      if (defects.length) failures.push({ id, view, defects });
    }
    try {
      await inspect('title');
      if (sku === 'odbrana') {
        await click('editor');
        await inspect('editor');
        await press('Escape');
        if (await by('home').isVisible()) await click('home');
        await click('campaign');
        for (let chapter = 0; chapter < 9; chapter++) {
          await click('region:' + chapter);
          await page.mouse.move(0, height - 1);
          await page.waitForTimeout(150);
          const clashes = await page.evaluate(() => {
            const edge = document.querySelector('.o-paper').getBoundingClientRect();
            const marks = [...document.querySelectorAll('.o-marker')].map((el) => ({
              name: el.ariaLabel,
              icon: el.querySelector('i').getBoundingClientRect(),
              text: el.querySelector('span').getBoundingClientRect(),
            }));
            const overlap = (a, b) =>
              a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
            const bad = [];
            for (const a of marks) {
              if (
                a.text.left < edge.left - 2 ||
                a.text.right > edge.right + 2 ||
                a.text.bottom > edge.bottom + 2
              )
                bad.push([
                  a.name,
                  'beyond map',
                  Math.round(
                    Math.max(edge.left - a.text.left, a.text.right - edge.right, a.text.bottom - edge.bottom),
                  ),
                ]);
              for (const b of marks)
                if (b !== a && (overlap(a.text, b.text) || overlap(a.text, b.icon)))
                  bad.push([a.name, b.name]);
            }
            return bad;
          });
          if (clashes.length) failures.push({ id, chapter, clashes });
        }
        await inspect('campaign');
        await click('launch:story');
        await by('hero').locator('.hero-face img').waitFor({ state: 'visible' });
        assert.ok(
          await by('hero')
            .locator('.hero-face img')
            .evaluate((img) => img.complete && img.naturalWidth > 0),
        );
        await inspect('play');
        await click('pad:0');
        await inspect('build');
      } else if (sku === 'katun') {
        await click('regions');
        await inspect('campaign');
        await press('Escape');
        await click('begin');
        await inspect('play');
        await click('build');
        await inspect('build');
        await click('market');
        await click('tab:1');
        await inspect('market');
      } else {
        await click('begin');
        await click('book:3');
        await inspect('campaign');
        await click('book:0');
        await click('join');
        await click('play:0');
        await inspect('play');
        await press('m');
        await inspect('map');
      }
    } catch (error) {
      await inspect('failure');
      throw error;
    } finally {
      await end();
    }
  }
}
console.log('Layout diagnostics', JSON.stringify(failures));
assert.equal(failures.length, 0);
console.log('Layout checks passed', cases, sizes.map(([w, h]) => w + '×' + h).join(', '));
