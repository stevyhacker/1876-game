import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rendering } from '../src/quality.ts';

test('Patch limits take effect on the first frame and do not require a DPR change', () => {
  for (const dpr of [0.75, 1, 2.75]) {
    const low = rendering('low', dpr, 1.6, false);
    assert.equal(low.ratio, 0.75);
    assert.equal(low.shadow, 512);
    assert.ok(rendering('medium', dpr, 1.6, false).ratio <= 1);
  }
  assert.equal(rendering('low', 0.6, 1.6, true).ratio, 0.6);
  assert.equal(rendering('high', 2.75, 1.6, true).ratio, 1.35);
  assert.equal(rendering('high', 1, 1.6, false).shadow, 2048);
  assert.equal(rendering('high', 2, 0.62, false).shadow, 512);
  assert.equal(rendering('low', 1, 0.62, true).ratio, 0.62);
});
