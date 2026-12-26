// Exercise the real touch HUD through rotation, including simulated cuts into
// the viewport for the camera, browser controls and home indicator.
import { strict as assert } from 'node:assert';
import { start, shot } from './runner.mjs';

const sizes = [
  [320, 568],
  [568, 320],
  [360, 640],
  [620, 350, 0, 47, 21],
  [393, 852, 59, 0, 34],
  [852, 393, 0, 59, 21],
  [400, 780],
  [834, 300],
  [932, 270, 0, 42, 16],
  [768, 1024, 24, 0, 20],
  [1024, 768, 24, 0, 20],
];
const run = await start();
const selected = process.argv.slice(2);
const locale = process.env.LOCALE || 'en-US';
const failures = [];
try {
  const p = await run.fresh(400, 780, { isMobile: true, hasTouch: true, locale, reducedMotion: 'reduce' });
  p.setDefaultTimeout(35000);
  async function check(state) {
    for (const [width, height, top = 0, side = 0, bottom = 0] of sizes) {
      if (selected.length && !selected.includes(width + 'x' + height)) continue;
      await p.setViewportSize({ width, height });
      await p.evaluate(
        async ({ top, side, bottom }) => {
          const root = document.documentElement;
          for (const [dir, value] of Object.entries({ top, left: side, right: side, bottom }))
            root.style.setProperty('--safe-' + dir, value + 'px');
          await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
        },
        { top, side, bottom },
      );
      if (state === 'more') {
        await p.locator('.k-more').tap();
        await p.locator('.k-extra').waitFor();
        assert.equal(await p.locator('.k-extra button').count(), 8);
      }
      const issues = await p.evaluate(
        ({ top, side, bottom, state }) => {
          const issues = [];
          const scope = state === 'title' ? '#k-home' : '#k-game';
          const controls = document.querySelectorAll(
            scope + ' :is(button,.k-stick):not(.k-plot,.k-contents *)',
          );
          const boxes = [];
          if (state === 'title') {
            const a = document.querySelector('.p-imprint').getBoundingClientRect();
            const b = document.querySelector('.p-launch').getBoundingClientRect();
            if (a.bottom > b.top + 1) issues.push('title overlaps start');
          }
          if (state === 'farm') {
            const farm = document.querySelector('.k-view').getBoundingClientRect();
            for (const marker of document.querySelectorAll('.k-plot.wild>span')) {
              const b = marker.getBoundingClientRect();
            if (document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2)?.closest('.k-onward'))
              issues.push('goal prompt covers a resource');
              if (
                !b.width ||
                b.left < side ||
                b.right > farm.right + 0.5 ||
                b.top < farm.top - 0.5 ||
                b.bottom > innerHeight - bottom
              )
                issues.push('resource out of reach');
            }
          }
          const header = document.querySelector('.k-top')?.getBoundingClientRect();
          const sheet = document.querySelector('.k-side')?.getBoundingClientRect();
          if (state === 'build' && sheet?.top < header?.bottom - 1) issues.push('sheet hides resources');
          for (const n of controls) {
            const r = n.getBoundingClientRect();
            if (!(r.width && r.height) || getComputedStyle(n).visibility === 'hidden') continue;
            const name = n.dataset.pc || n.className;
            const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
            const why = [];
            if (r.width < 43.9 || r.height < 43.9) why.push('small');
            if (
              r.left < side - 0.6 ||
              r.top < top - 0.6 ||
              r.right > innerWidth - side + 0.6 ||
              r.bottom > innerHeight - bottom + 0.6
            )
              why.push('outside');
            // The stick intentionally extends its circular hit area by 12 px.
            if (
              n.matches('button') &&
              (n.scrollWidth > n.clientWidth + 3 || n.scrollHeight > n.clientHeight + 3)
            )
              why.push('overflow');
            for (const [other, b] of boxes) {
              if (
                Math.min(b.right, r.right) - Math.max(b.left, r.left) > 1 &&
                Math.min(b.bottom, r.bottom) - Math.max(b.top, r.top) > 1
              )
                why.push('overlaps ' + other);
            }
            boxes.push([name, r]);
            if (!n.disabled && !n.contains(hit)) why.push('under ' + (hit?.className || hit?.tagName));
            if (why.length) issues.push([name, ...why, ...[r.x, r.y, r.width, r.height].map(Math.round)]);
          }
          return issues;
        },
        { top, side, bottom, state },
      );
      const tag = [locale, width + 'x' + height, state].join('-');
      if (issues.length) failures.push([tag, issues]);
      if (process.env.PHOTOS?.split(',').includes(String(width))) await shot(p, tag);
      if (state === 'more') await p.locator('.k-more').tap();
    }
    console.log(state, 'checked', failures.length, 'layouts with issues so far');
  }
  const tap = (sel) => p.locator(sel).tap();
  await check('title');
  await tap('.trail-start');
  await p.locator('.k-on-foot .k-stick').waitFor();
  await check('walk');
  await tap('.k-switch');
  await p.locator('[data-mode="farm"]').waitFor();
  await check('farm');
  await tap('.k-primary [data-pc="build"]');
  await p.locator('.k-buildlist').waitFor();
  await check('build');
  await tap('[data-pc="plan:haystack"]');
  await check('place');
  await tap('.cancel3');
  await check('more');
  if (failures.length) console.log(JSON.stringify(failures));
  assert.deepEqual(failures, []);
  console.log('Safe areas, target sizes, hit testing and rotation passed', locale);
} finally {
  await run.close();
}
