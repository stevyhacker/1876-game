import assert from 'node:assert/strict';
import { run } from './harness.mjs';

const barter = {
  cnr: [
    'Zamijeni 1 kolut sira za 7 komada drveta',
    'Zamijeni 1 kolut sira za 6 kamenova',
    'Zamijeni 1 kolut sira za 7 snopova sijena',
    'Zamijeni 4 mjere mlijeka za 1 kolut sira',
    'Zamijeni 5 komada drveta i 3 kamena za 5 snopova sijena',
    'Zamijeni 2 koluta sira za 2 ovce',
  ],
  en: [
    'Trade 1 cheese for 7 wood',
    'Trade 1 cheese for 6 stone',
    'Trade 1 cheese for 7 hay',
    'Trade 4 milk for 1 cheese',
    'Trade 5 wood and 3 stone for 5 hay',
    'Trade 2 cheese for 2 sheep',
  ],
};

await run('katun', async ({ origin, page, tap, snap }) => {
  const button = (key) => '[data-action="' + key + '"]';
  const market = page.locator('dialog[open]');
  const offer = (name) => market.getByRole('button', { name, exact: true });
  const stock = () => page.evaluate(() => JSON.parse(localStorage.getItem('katun:mobile:1:0')).stock);
  const checkPantry = async () => {
    const saved = await stock();
    for (const item of ['wood', 'stone', 'hay', 'milk', 'cheese']) {
      const value = market.locator('[data-stock=' + item + ']');
      assert.equal(await value.innerText(), String(saved[item]));
      const name = await value.locator('..').getAttribute('aria-label');
      assert.ok(name.endsWith(' ' + saved[item]), name);
    }
    return saved;
  };
  const check = async (count, language) => {
    const controls = market.locator('button.contract');
    await controls.first().waitFor();
    const names = await controls.evaluateAll((all) => all.map((b) => b.getAttribute('aria-label')));
    assert.equal(names.length, count);
    assert.equal(new Set(names).size, count);
    for (const name of names) {
      assert.match(name, language === 'en' ? /^Trade \d+ .+ for \d+ .+/ : /^Zamijeni \d+ .+ za \d+ .+/);
      assert.equal(await offer(name).count(), 1);
    }
    return names;
  };
  await page.goto(origin);
  for (const [language, expected] of Object.entries(barter)) {
    await page.evaluate((code) => {
      localStorage.clear();
      localStorage.setItem('1876.language', JSON.stringify(code));
    }, language);
    await page.reload();
    await tap('#cover ' + button('play'));
    await tap(button('speed'));
    await tap(button('speed'));
    await tap('.lot[data-kind=pasture]');
    await page.waitForFunction(
      () =>
        Number(
          document.querySelector('.larder [title="Mlijeko"] b, .larder [title="Milk"] b')?.textContent,
        ) >= 4,
      null,
      { timeout: 20000 },
    );
    await tap('.rural ' + button('pazar'));
    await check(3, language);
    await tap(button('pazar:2'));
    await check(12, language);
    await tap(button('pazar:1'));
    assert.deepEqual(await check(6, language), expected);
    await checkPantry();
    await snap('barter-' + language);
    // Both wood and hay cost one cheese and pay seven. Choose solely by the
    // accessible name, then verify which resource actually reached the farm.
    await offer(expected[3]).tap();
    const before = await checkPantry();
    await offer(expected[2]).tap();
    const after = await checkPantry();
    assert.equal(after.cheese, before.cheese - 1);
    assert.equal(after.wood, before.wood);
    assert.equal(after.hay, before.hay + 7);
  }
});
