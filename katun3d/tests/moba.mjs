// Exercise the real family buttons and persistence on the built browser edition.
import { strict as assert } from 'node:assert';
import { start, shot } from './runner.mjs';

const run = await start();
try {
  for (const phone of [false, true]) {
    const p = await run.fresh(phone ? 375 : 1170, phone ? 812 : 730, {
      locale: phone ? 'sr-Latn-ME' : 'en-US',
      isMobile: phone,
      hasTouch: phone,
    });
    p.setDefaultTimeout(35000);
    const press = (selector) => (phone ? p.locator(selector).tap() : p.locator(selector).click());
    const tag = phone ? 'moba-touch' : 'moba-desktop';
    await press('.farm-start');
    await p.locator('[data-mode=farm]').waitFor();
    if (phone) await press('.k-onward');
    const card = p.locator('.k-moba');
    await card.waitFor();
    assert.match(await card.innerText(), phone ? /Moba/ : /Family work/);
    assert.equal(await card.locator('button').count(), 2);
    const pick = card.locator('button').nth(phone ? 1 : 0);
    await pick.scrollIntoViewIfNeeded();
    const ready = await pick.boundingBox();
    assert.ok(ready.height >= 44 && ready.width >= 44);
    assert.ok(await card.evaluate((el) => el.scrollWidth <= el.clientWidth + 1));
    await shot(p, tag);
    const stock = p.locator(phone ? '[data-stock=wood]' : '[data-stock=hay]');
    const before = Number(await stock.textContent());
    if (phone) await pick.tap();
    else await pick.press('Enter');
    await p.locator('.k-moba.complete').waitFor({ state: 'attached' });
    assert.equal(Number(await stock.textContent()), before + 7);
    assert.equal(await card.locator('button').count(), 0);
    const result = await card.textContent();
    assert.match(result, /4\/5/);
    if (phone && !(await card.isVisible())) await press('.k-onward');
    await card.scrollIntoViewIfNeeded();
    await shot(p, tag + '-done');
    await p.reload();
    await press('.primary[data-pc=begin]');
    await p.locator('[data-mode=farm]').waitFor();
    assert.equal(await card.textContent(), result, 'reload should not award the favour twice');
    assert.equal(Number(await stock.textContent()), before + 7);
    await p.close();
    console.log(tag, 'passed');
  }
} finally {
  await run.close();
}
