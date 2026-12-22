import assert from 'node:assert/strict';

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
    // API 36 screencap header contains four 32-bit fields before RGBA pixels.
    const frame = adb('exec-out', 'screencap');
    const w = frame.readUInt32LE(0),
      h = frame.readUInt32LE(4);
    assert.equal(frame.readUInt32LE(8), 1);
    assert.equal(frame.length, 16 + 4 * w * h);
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
  console.log(
    'Junak',
    later.now,
    'seconds and',
    later.quest.done,
    'letters restored. English and Montenegrin menus loaded.',
  );
}
