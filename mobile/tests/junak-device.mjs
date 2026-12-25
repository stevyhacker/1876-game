import assert from 'node:assert/strict';
import { start } from '../junak/adventure.ts';
import { blank } from '../junak/legacy.ts';
import { walk } from './runner.mjs';

function screen(adb) {
  // API 36 screencap returns four 32-bit fields, then RGBA pixels.
  const frame = adb('exec-out', 'screencap');
  const w = frame.readUInt32LE(0),
    h = frame.readUInt32LE(4);
  assert.equal(frame.readUInt32LE(8), 1);
  assert.equal(frame.length, 16 + 4 * w * h);
  return { frame, w, h };
}

// A stale tile can cover a button even when the DOM and accessibility tree are correct.
// Compare the same opaque sheet on successive openings. Ignore the moving cover around it.
async function checkSheet({ act, visible, check, wait, adb }) {
  let reference;
  for (let n = 0; n < 4; n++) {
    if (n) {
      await act('close');
      await visible('#cover [data-action="heroes:0"]');
      await act('heroes:0');
    }
    await visible('dialog[open] [data-action="heroes:3"]');
    await wait(900);
    const [left, top, right, bottom] = await check(`(() => {
      const r = document.querySelector('dialog[open]').getBoundingClientRect();
      return [r.left + 10, r.top + 10, r.right - 10, r.bottom - 10].map(x => Math.round(x * devicePixelRatio));
    })()`);
    const { frame, w, h } = screen(adb);
    assert.ok(left >= 0 && right <= w && top >= 0 && bottom <= h && right > left && bottom > top);
    if (!reference) {
      reference = frame;
      continue;
    }
    assert.equal(frame.length, reference.length);
    let changed = 0;
    for (let y = top; y < bottom; y++)
      for (let x = left; x < right; x++) {
        const i = 16 + 4 * (w * y + x);
        if (
          Math.abs(frame[i] - reference[i]) > 40 ||
          Math.abs(frame[i + 1] - reference[i + 1]) > 40 ||
          Math.abs(frame[i + 2] - reference[i + 2]) > 40
        )
          changed++;
      }
    const fraction = changed / ((bottom - top) * (right - left));
    assert.ok(fraction < 0.001, 'Heroes panel changed on reopening by ' + (100 * fraction).toFixed(2) + '%');
  }
  console.log('Four matching Heroes panels from the Android display');
}

// Generate a valid save just before victory using the same simulation as
// the campaign tests. The installed game finishes the chapter itself.
function lastCheckpoint(id, seal) {
  const run = start(blank(), 'campaign', id);
  let save;
  for (let i = 0; i < 500 && !run.end; i++) {
    save = JSON.stringify(run);
    walk(run, 12, 0, seal);
  }
  assert.equal(run.end, 'won');
  return save;
}

async function checkVictory({ act, visible, check, snap, adb, restart, wait }) {
  const original = await check('JSON.parse(Native1876.initialState()).mirror');
  const put = (key, value) =>
    check('Native1876.postMessage(' + JSON.stringify(JSON.stringify({ type: 'save', key, value })) + ')');
  const profile = 'junak:mobile:1:profile',
    campaign = 'junak:mobile:1:campaign';
  try {
    // Full rewards used to hide the lower row. With fewer rewards an
    // Android WebView tile could obscure the title even after animation.
    for (const [id, seal] of [[0, true], [1, false]]) {
      await put(profile, JSON.stringify(blank()));
      await put(campaign, lastCheckpoint(id, seal));
      await restart();
      await act('play');
      await visible('.j-result .j-awards');
      // The WebView can report the result while the display still shows
      // the illustrated cover. Wait for the dimmed backdrop and paper
      // below the heading, independently of the title under test.
      let painted = false;
      for (let attempt = 0; attempt < 12 && !painted; attempt++) {
        await wait(300);
        const { frame, w, h } = screen(adb);
        let paper = 0;
        for (let i = 3; i < 17; i++) {
          const p = 16 + 4 * (w * Math.floor(h * 0.43) + Math.floor((w * i) / 20));
          if (frame[p] > 170 && frame[p + 1] > 150 && frame[p + 2] > 100) paper++;
        }
        const corner = 16 + 4 * (w * Math.floor(h * 0.07) + Math.floor(w * 0.12));
        painted = frame[corner] < 100 && paper >= 7;
      }
      assert.ok(painted, 'Victory panel did not reach the Android display');
      await snap('victory-' + id);
      const [x, y, width, scale] = await check(`(() => {
        const r = document.querySelector('.j-result .sheet').getBoundingClientRect();
        return [r.left, r.top, r.width, devicePixelRatio];
      })()`);
      const { frame, w } = screen(adb);
      // Sample the parchment on either side of the title, excluding the close icon.
      for (let dy = 14; dy < 48; dy += 5) {
        let bright = 0, count = 0;
        for (let dx = 24; dx < width - 70; dx += 3) {
          const offset = 16 + 4 * (Math.floor((y + dy) * scale) * w + Math.floor((x + dx) * scale));
          if (frame[offset] > 154 && frame[offset + 1] > 100) bright++;
          count++;
        }
        assert.ok(bright > 0.5 * count, 'Stale pixels across the victory title');
      }
      assert.ok(await check(`[...document.querySelectorAll('.j-result button')].every(b => {
        const r = b.getBoundingClientRect();
        return b.contains(document.elementFromPoint(r.left + r.width / 2, r.bottom - 3));
      })`), 'Hidden victory control');
      await act('home');
      await visible('#cover .start');
    }
  } finally {
    for (const key of [profile, campaign]) await put(key, original[key] ?? 'null');
    await restart();
  }
  console.log('Both victory headers and all action buttons visible on the Android display');
}

export async function test({ rotateCheck, act, visible, check, restart, background, key, snap, wait, adb }) {
  const data = () =>
    check('JSON.parse(JSON.parse(Native1876.initialState()).mirror["junak:mobile:1:campaign"])');
  await act('heroes:0');
  if (process.env.CHECK_FRAMES === '1') await checkSheet({ act, visible, check, wait, adb });
  await act('heroes:3');
  await act('vow:2');
  await act('close');
  await act('campaign');
  await act('book:0');
  await snap('map');
  await rotateCheck();
  await act('brief:0');
  await act('begin:0');
  if (await check('!!document.querySelector("[data-action=\\"start:0\\"]")')) await act('start:0');
  await visible('.task');
  await wait(930);
  await snap('field');
  await act('objective');
  assert.match(await check('document.querySelector("dialog[open] .targets").innerText'), /Cilj/);
  await snap('route');
  await act('walk-0');
  await wait(2500);
  await background();
  await visible('dialog[open]');
  const prior = await data();
  assert.ok(prior.now > 0.1 && prior.kit.vow === 2 && prior.quest.id === 0);
  assert.ok(prior.hero.x !== -570 || prior.quest.path.length > 0);
  await snap('paused');
  await rotateCheck(true);
  await restart();
  assert.deepEqual(await data(), prior);
  // Reproduce a host interruption during the one-frame loading indicator.
  // Sending both callbacks in the same frame also exercises a fast resume.
  await check(`document.querySelector('#cover [data-action=play]').addEventListener('click', () => {
    requestAnimationFrame(() => {
      window.onMountainEvent({ type: 'suspend' });
      window.onMountainEvent({ type: 'resume' });
    });
  }, { once: true })`);
  await act('play');
  await visible('#cover:not([hidden]) [data-action=play]:enabled');
  assert.deepEqual(await data(), prior);
  console.log('An interruption during launch preserves the saved run and leaves Resume available');
  await act('play');
  await visible('#game:not([hidden]) .task, dialog[open].j-draft [data-action^="pick:"]');
  assert.ok((await check('document.querySelector(".health small").textContent')).endsWith('/ 140'));
  await wait(700);
  if (await check('!!document.querySelector("dialog[open].j-draft")')) await snap('choice');
  else {
    key('KEYCODE_BACK');
    await wait(520);
  }
  await visible('dialog[open]');
  if (await check('!!document.querySelector("dialog[open].j-draft")')) await act('close');
  await visible('dialog[open].j-options [data-action=home]');
  await act('home');
  const later = await data();
  assert.ok(later.now >= prior.now && later.quest.done >= prior.quest.done);
  if (process.env.CHECK_FRAMES === '1') {
    await rotateCheck(false, () => checkVictory({ act, visible, check, snap, adb, restart, wait }));
    assert.deepEqual(await data(), later);
  }
  console.log(
    'Junak',
    later.now,
    'seconds and',
    later.quest.done,
    'letters restored. English and Montenegrin menus loaded.',
  );
}
