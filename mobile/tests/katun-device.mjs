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
  await rotateCheck(true);
  await act('pazar');
  await act('pazar:1');
  await visible('[data-action="pazar:1"]');
  await snap('barter');
  const labels = await check(
    `Array.from(document.querySelectorAll('[data-action^="exchange:"]'), b => b.getAttribute('aria-label'))`,
  );
  assert.equal(labels.length, 6);
  assert.equal(new Set(labels).size, 6);
  for (const label of labels) assert.match(label, /^Zamijeni \d+ .+ za \d+ .+/);
  if (process.env.CHECK_FRAMES === '1') {
    // This AVD is disposable. Check Android's accessibility bridge as well as the DOM.
    const xml = '/data/local/tmp/1876-market.xml';
    // The first accessibility request can precede the WebView's child nodes.
    // Wait for the native market tab before checking the names of its offers.
    let tree = '';
    for (let attempt = 0; attempt < 4; attempt++) {
      shell('uiautomator', 'dump', xml);
      tree = shell('cat', xml);
      if (tree.includes('"Trampa"')) break;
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
  await act('close');
  await act('family');
  await snap('family');
  await act('person:2');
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
