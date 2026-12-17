import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  cheapestWindow,
  currentSlot,
  getSpotPrices,
  parsePrices,
  resetPriceCache,
  retailPrice,
  stats,
  withRetail,
} from '../src/prices.js';
import { normalizeConfig } from '../src/config.js';

const H = 3600;
// 2026-06-10 10:00 UTC
const T0 = Date.UTC(2026, 5, 10, 10) / 1000;

test('retailPrice applies coefficient, supplement and VAT', () => {
  const c = normalizeConfig({ coefficient: 1.1, fixed_cents: 10, vat_percent: 6 });
  // (100/1000*1.1 + 0.10) * 1.06
  assert.ok(Math.abs(retailPrice(100, c) - 0.2226) < 1e-9);
});

test('parsePrices averages quarter-hours per hour and skips nulls', () => {
  const body = {
    unix_seconds: [T0, T0 + 900, T0 + 1800, T0 + 2700, T0 + H],
    price: [10, 20, 30, 40, null],
  };
  assert.deepEqual(parsePrices(body), [{ start: T0, spot: 25 }]);
});

test('parsePrices rejects an unexpected body', () => {
  assert.throws(() => parsePrices({}), /Unexpected/);
});

test('currentSlot, stats and cheapestWindow', () => {
  const slots = withRetail(
    [100, 50, 20, 30, 200].map((spot, i) => ({ start: T0 + i * H, spot })),
    normalizeConfig({ vat_percent: 0 }),
  );
  const now = (T0 + 1800) * 1000;
  assert.equal(currentSlot(slots, now).spot, 100);
  assert.equal(currentSlot(slots, (T0 + 9 * H) * 1000), undefined);
  assert.equal(stats(slots).min, 0.02);
  const window = cheapestWindow(slots, 2, now);
  assert.equal(window.start, T0 + 2 * H);
  assert.ok(Math.abs(window.average - 0.025) < 1e-9);
  assert.equal(cheapestWindow(slots, 10, now), undefined);
});

test('getSpotPrices fetches Energy-Charts for BE, caches, and reports HTTP errors', async () => {
  resetPriceCache();
  const urls = [];
  const fetchFn = async (url) => {
    urls.push(url);
    return { ok: true, json: async () => ({ unix_seconds: [T0], price: [42] }) };
  };
  const now = T0 * 1000;
  const first = await getSpotPrices({ now, fetchFn });
  await getSpotPrices({ now: now + 1000, fetchFn });
  assert.equal(urls.length, 1, 'second call served from cache');
  assert.match(urls[0], /bzn=BE/);
  assert.equal(first[0].spot, 42);

  await assert.rejects(
    getSpotPrices({ force: true, now, fetchFn: async () => ({ ok: false, status: 503 }) }),
    /HTTP 503/,
  );
  resetPriceCache();
});
