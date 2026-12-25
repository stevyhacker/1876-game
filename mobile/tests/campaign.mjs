// Run the whole campaign from a blank profile. Only the browser's animation
// clock is advanced. There are no direct calls into a live game or save edits.
import assert from 'node:assert/strict';
import { english, chooseLanguage } from './walkthrough.mjs';
import { run } from './harness.mjs';
import { maps } from '../odbrana/campaign.ts';
import { basic } from '../odbrana/front.ts';
import { heroes } from '../odbrana/arsenal.ts';
import { defend } from './commander.ts';
import { Atlas } from '../../v2/src/map.ts';

await run(
  'odbrana',
  async ({ page, snap, origin, rotate }) => {
    await page.addInitScript(() => {
      let seq = 0,
        now = 0;
      const queue = new Map();
      window.requestAnimationFrame = (f) => {
        queue.set(++seq, f);
        return seq;
      };
      window.cancelAnimationFrame = (i) => queue.delete(i);
      window.elapse = (ms) => {
        function frame(dt) {
          now += dt;
          const frames = [...queue.values()];
          queue.clear();
          for (const fn of frames) fn(now);
        }
        frame(0);
        while (ms > 0) {
          const n = Math.min(ms, 100);
          frame(n);
          ms -= n;
        }
      };
    });
    const advance = async (seconds = 0) => page.evaluate((secs) => window.elapse(1000 * secs), seconds);
    const button = (id) =>
      page.locator('section:not([inert]) button[data-action="' + id + '"]:visible').first();
    async function tap(id, optional = false) {
      const handle = button(id);
      if (optional && (await handle.count()) && (await handle.isDisabled())) return false;
      const [x, y] = await handle.evaluate((el) => {
        if (el.disabled) throw Error('Disabled ' + el.dataset.action);
        el.scrollIntoView({ block: 'nearest' });
        const r = el.getBoundingClientRect(),
          x = r.x + r.width / 2,
          y = r.y + r.height / 2;
        const over = document.elementFromPoint(x, y);
        if (!el.contains(over))
          throw Error('Blocked ' + el.dataset.action + ' by ' + over?.outerHTML.slice(0, 77));
        return [x, y];
      });
      await page.touchscreen.tap(x, y);
      await advance();
      return true;
    }
    async function layout(field) {
      const box = await page.evaluate(() => {
        const r = (s) => document.querySelector(s).getBoundingClientRect();
        const header = r('.defencebar'),
          footer = r('.arsenal');
        const w = innerWidth,
          h = innerHeight;
        const covered = [];
        for (const element of document.querySelectorAll('.buildpad,.defencebar button,.arsenal button')) {
          const q = element.getBoundingClientRect();
          if (
            q.width < 43.9 ||
            q.height < 43.9 ||
            (!element.disabled &&
              !element.contains(document.elementFromPoint(q.x + q.width / 2, q.y + q.height / 2)))
          )
            covered.push(element.dataset.action);
        }
        return {
          w,
          h,
          covered,
          sites: Array.from(document.querySelectorAll('.buildpad'), (site) => [site.offsetLeft, site.offsetTop]),
          top: header.bottom + 3,
          bottom: h - footer.top + 2,
          left: header.left - 7,
          right: w - header.right - 7,
        };
      });
      assert.deepEqual(box.covered, [], `Obstructed controls at ${box.w}×${box.h}`);
      // The mobile battlefield reserves the scout marker's full touch area
      // beneath the tutorial. Check our aim coordinates against every site
      // so layout changes can't silently redirect a power to the wrong road.
      const atlas = new Atlas(box.w, box.h, { ...box, portraitGap: 66 });
      assert.equal(box.sites.length, field.sites.length);
      for (const [i, [left, top]] of box.sites.entries()) {
        const p = atlas.screen(field.sites[i]);
        assert.ok(Math.abs(left - p.x) < 1 && Math.abs(top - p.y) < 1, 'Map alignment at site ' + i);
      }
      return atlas;
    }
    async function play(b) {
      const atlas = await layout(b.field);
      await tap('speed');
      let previous = 0,
        blocked = 0;
      const tick = async (end) => {
        const ms = (end - previous) / 120;
        if (ms > 0) await advance(ms + (previous === 0 ? 0.003 : 0));
        previous = end;
      };
      for (const [at, kind, a, n] of b.moves) {
        await tick(at);
        if (await button('retry').count()) break;
        if (kind === 'place' || kind === 'raise') {
          await tap('site:' + a);
          if (!(await tap(kind + ':' + n, true))) {
            blocked++;
            await tap('cancel');
          }
        } else if (['hero', 'slide', 'aid'].includes(kind)) {
          if (await tap(kind === 'hero' ? 'move' : kind, true)) {
            const { x, y } = atlas.screen({ x: a, y: n });
            await page.touchscreen.tap(x, y);
            await advance();
            if (await page.locator('.aiming').count()) await tap('cancel');
          }
        } else await tap(kind, true);
        if (
          [5, 17, 23, 29, 32, 35].includes(b.field.id) &&
          at >= b.clock * 0.69 &&
          !documented.has(b.field.id)
        ) {
          documented.add(b.field.id);
          await snap('battle-' + b.field.id);
          if (b.field.id === 29) {
            const before = page.viewportSize();
            await rotate(390, 844);
            await advance();
            await layout(b.field);
            await snap('final-portrait');
            await rotate(before.width, before.height);
            await advance();
          }
        }
      }
      if (!(await button('retry').count())) await tick(b.clock + 60 * 24);
      const result = await page.locator('#library .endpaper').innerText();
      if (english) assert.match(result, /Waves/);
      const stars = await page.locator('.endpaper .rating .got').count();
      console.log(
        b.field.id + 1,
        b.field.name,
        stars + ' stars',
        blocked + ' deferred prices',
        result.slice(0, 52).replaceAll('\n', ' '),
      );
      return stars;
    }
    await page.goto(origin);
    await page.evaluate(() => document.fonts.ready);
    await advance();
    await chooseLanguage(page, advance);
    await tap('map');
    const documented = new Set();
    let points = 0,
      rank = 0,
      school = 0,
      hero = 0,
      total = 0;
    const training = [0, 1, 0, 3, 0, 1, 1, 3];
    const resolutions = [
      [390, 844],
      [844, 390],
      [320, 568],
      [568, 320],
      [430, 932],
      [768, 1024],
    ];
    for (const { id, chapter } of maps.slice(0, Number(process.env.STAGES) || maps.length)) {
      const [w, h] = resolutions[id % resolutions.length];
      await rotate(w, h);
      await advance();
      await tap('region:' + chapter);
      await tap('brief:' + id);
      const desired = Math.min(8, Math.floor(total / 2));
      const perks = { coins: 0, stone: 0, hearts: 0, time: 0 };
      for (const k of training.slice(0, desired)) perks[['coins', 'stone', 'hearts', 'time'][k]]++;
      let plan;
      // Find a practical route independently of the browser being played.
      outer: for (const chosen of [hero, 1, 3, 2, 0]) {
        if (heroes[chosen].unlock > id) continue;
        for (const guild of [school, 2, 1, 0]) {
          for (const strategy of [2, 0, 1, 3]) {
            const test = defend({ ...basic(id), perks, school: guild, hero: chosen }, strategy);
            if (!plan || test.hp > plan.hp) plan = test;
            if (plan.hp === 20) break outer;
          }
        }
      }
      assert.equal(plan.mode, 'won');
      if (points !== desired || plan.config.school !== school || plan.config.hero !== hero) {
        await tap('team');
        if (hero !== plan.config.hero) {
          hero = plan.config.hero;
          await tap('face:' + hero);
          await tap('select:' + hero);
        }
        if (school !== plan.config.school) {
          school = plan.config.school;
          await tap('guild:' + school);
        }
        while (points < desired) await tap('add:' + training[points++]);
        await tap('back');
      }
      if (id === 29) await snap('final-brief');
      await tap('start:story');
      const stars = await play(plan);
      assert.ok(stars > 0, 'Defeat at ' + maps[id].name);
      total += stars;
      if ([5, 29, 32, 35].includes(id)) await snap('win-' + id);
      if (id === 29) assert.match(await page.locator('.endpaper').innerText(), /Vučji do/);
      await tap('map');
      rank++;
    }
    console.log('Cleared', rank, 'maps with', total, 'stars');
  },
  { reducedMotion: 'reduce' },
);
