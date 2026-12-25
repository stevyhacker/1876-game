import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
export async function test({
  rotateCheck,
  act,
  tap,
  visible,
  check,
  restart,
  background,
  snap,
  key,
  wait,
  shell,
}) {
  const data = () => check('JSON.parse(JSON.parse(Native1876.initialState()).mirror["katun:mobile:1:0"])');
  await act('routes');
  await act('region:0');
  await visible('.lot[data-kind=pasture]');
  await wait(1100);
  await snap('spring');
  await rotateCheck(true, async () => {
    const point = await check(`(() => {
      const r = document.querySelector('.lot[data-kind=pasture] i').getBoundingClientRect();
      return [r.left + r.width / 2, r.bottom - 4].map(x => Math.round(x * devicePixelRatio));
    })()`);
    shell('input', 'tap', ...point.map(String));
    await visible('.lot.grazing');
    assert.ok(await check('document.querySelector(".lot[data-kind=pasture]").classList.contains("grazing")'));
    await snap('game-left');
    console.log('Tapped the lower edge of the pasture badge and sent the flock to the right plot');
  });
  await act('pazar');
  await visible('dialog[open] [data-action="pazar:0"].on');
  await act('pazar:1');
  // The Barter tab exists even when Friends is selected. Wait for the
  // single tap to change the active view before reading the five balances.
  await visible('dialog[open] [data-action="pazar:1"].on');
  const { stock } = await data();
  for (const k of ['wood', 'stone', 'hay', 'milk', 'cheese']) {
    assert.equal(await check('document.querySelector("[data-stock=' + k + ']").innerText'), String(stock[k]));
  }
  await snap('barter');
  const labels = await check(
    `Array.from(document.querySelectorAll('[data-action^="exchange:"]'), b => b.getAttribute('aria-label'))`,
  );
  assert.equal(labels.length, 6);
  assert.equal(new Set(labels).size, 6);
  for (const label of labels) assert.match(label, /^Zamijeni \d+ .+ za \d+ .+/);
  if (process.env.CHECK_FRAMES === '1') {
    // This AVD is disposable. Check Android's accessibility bridge as well as the DOM.
    // Android 16's UiAutomation process can disconnect while WebView adds its
    // child nodes. Retry only the read, with a fresh file for every attempt.
    let tree = '';
    for (let attempt = 0; attempt < 4; attempt++) {
      const xml = '/data/local/tmp/1876-market-' + attempt + '.xml';
      try {
        shell('uiautomator', 'dump', xml);
        tree = shell('cat', xml);
        if (tree.includes('"Trampa"') && labels.every((label) => tree.includes('"' + label + '"'))) break;
      } catch (error) {
        if (attempt === 3) throw error;
        console.warn('Retrying Android accessibility snapshot', error.message);
      }
      await wait(650);
    }
    writeFileSync('device/katun/barter.xml', tree);
    assert.ok(tree.includes('"Trampa"'), 'Android did not expose the market controls');
    for (const label of labels) assert.ok(tree.includes('"' + label + '"'), label);
    assert.ok(!tree.includes('"1 7"'));
    console.log('Android accessibility exposes all six unique barter names');
  }
  await act('close');
  await tap('.lot[data-kind=forest]');
  await act('flock');
  await visible('dialog[open] [data-action=shear]');
  if (await check('!document.querySelector("[data-action=shear]").disabled')) await act('shear');
  await snap('herd');
  await rotateCheck(false, async () => {
    assert.ok(await check(`(() => {
      const pair = document.querySelector('[data-action=mate]');
      const r = pair.getBoundingClientRect();
      return pair.contains(document.elementFromPoint(r.left + r.width / 2, r.bottom - 3));
    })()`), 'Pair should be reachable without scrolling');
    await snap('herd-wide');
  });
  await act('close');
  await act('family');
  await visible('dialog[open] [data-action="person:2"]');
  assert.match(await check(`document.querySelector('dialog[open] [data-action="person:2"]').innerText`), /Nasljednica/);
  await snap('family');
  await act('person:2');
  await visible('dialog[open] .person');
  // The selected heir is deliberately disabled and excluded from hit testing.
  assert.deepEqual(
    await check(`(() => {
      const label = document.querySelector('dialog[open] [data-action=heir]');
      return [label.checkVisibility(), label.disabled, label.innerText];
    })()`),
    [true, true, 'Izabrana nasljednica'],
  );
  await act('close');
  await act('close');
  await background();
  await visible('dialog[open]');
  const previous = await data();
  assert.ok(previous.sheared && previous.stock.wool >= 7);
  await snap('pause');
  await restart();
  assert.deepEqual(await data(), previous);
  await act('play');
  await visible('.lot[data-kind=pasture]');
  await wait(1000);
  await snap('resumed');
  key('KEYCODE_BACK');
  await wait(530);
  await visible('dialog[open] [data-action="home"]');
  console.log(
    'Katun preserved ' +
      previous.kin.length +
      ' family members and ' +
      previous.stock.wool +
      ' wool after a force stop',
  );
}
