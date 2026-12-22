import assert from 'node:assert/strict';
export const english = process.env.MOBILE_LANGUAGE === 'en';

// Use the same visible control as a first-time visitor. These tests have an
// external frame clock, so wait for the new document before advancing it.
export async function chooseLanguage(page, advance) {
  if (!english) return;
  await Promise.all([page.waitForEvent('domcontentloaded'), page.locator('#cover [data-action=screen]').tap()]);
  await page.evaluate(() => document.fonts.ready);
  await advance();
  assert.equal(await page.locator('html').getAttribute('lang'), 'en');
  await page.getByRole('button', { name: /^play$/i }).waitFor();
}
