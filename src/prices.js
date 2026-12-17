// -----------------------------------------------------------------------------
// Belgian day-ahead electricity prices (the basis of hourly dynamic contracts).
//
// Source: the public Energy-Charts API (Fraunhofer ISE), bidding zone BE, no
// account and no API key. It returns the spot price in €/MWh; the retail price
// is computed from the user's own formula (see config.js). Quarter-hour data
// is averaged per clock hour, to match an hourly contract.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';

const logger = createLogger({ name: 'prices' });

const API_URL = 'https://api.energy-charts.info/price';
const HOUR_S = 3600;
const CACHE_MS = 15 * 60 * 1000;

/** Retail price in €/kWh from a spot price in €/MWh. */
export function retailPrice(spotEurMwh, config) {
  const energy = (spotEurMwh / 1000) * config.coefficient + config.fixed_cents / 100;
  return energy * (1 + config.vat_percent / 100);
}

/**
 * Turn the API body into hourly slots, averaging sub-hourly values.
 * @returns {{ start: number, spot: number }[]} start = unix seconds, sorted
 */
export function parsePrices(body) {
  const times = body?.unix_seconds;
  const prices = body?.price;
  if (!Array.isArray(times) || !Array.isArray(prices) || times.length !== prices.length) {
    throw new Error('Unexpected price API response');
  }
  const hours = new Map();
  times.forEach((time, i) => {
    if (typeof prices[i] !== 'number') return; // not published yet (null)
    const start = Math.floor(time / HOUR_S) * HOUR_S;
    const bucket = hours.get(start) ?? { sum: 0, count: 0 };
    bucket.sum += prices[i];
    bucket.count += 1;
    hours.set(start, bucket);
  });
  return [...hours.entries()]
    .map(([start, { sum, count }]) => ({ start, spot: sum / count }))
    .sort((a, b) => a.start - b.start);
}

const isoDay = (ms) => new Date(ms).toISOString().slice(0, 10);

/** Fetch yesterday..tomorrow so any "current hour" is covered. */
export async function fetchSpotPrices(now = Date.now(), fetchFn = fetch) {
  const url = `${API_URL}?bzn=BE&start=${isoDay(now - 86_400_000)}&end=${isoDay(now + 86_400_000)}`;
  logger.debug('Price request ->', url);
  const response = await fetchFn(url, { signal: AbortSignal.timeout(15_000) });
  if (!response.ok) {
    throw new Error(`Energy-Charts HTTP ${response.status}`);
  }
  return parsePrices(await response.json());
}

let cache = { at: 0, slots: [] };

/** Cached fetch: the day-ahead prices change once a day. `force` bypasses it. */
export async function getSpotPrices({ force = false, now = Date.now(), fetchFn } = {}) {
  if (!force && cache.slots.length > 0 && now - cache.at < CACHE_MS) {
    return cache.slots;
  }
  const slots = await fetchSpotPrices(now, fetchFn);
  cache = { at: now, slots };
  return slots;
}

export function resetPriceCache() {
  cache = { at: 0, slots: [] };
}

/** Slots with their retail price (€/kWh). */
export function withRetail(slots, config) {
  return slots.map((slot) => ({ ...slot, price: retailPrice(slot.spot, config) }));
}

/** The slot containing `now`, or undefined. */
export function currentSlot(slots, now = Date.now()) {
  const nowS = Math.floor(now / 1000);
  return slots.find((slot) => slot.start <= nowS && nowS < slot.start + HOUR_S);
}

/** Slots of the local calendar day (Europe/Brussels) containing `now`. */
export function todaySlots(slots, now = Date.now()) {
  const day = (s) =>
    new Date(s * 1000).toLocaleDateString('en-CA', { timeZone: 'Europe/Brussels' });
  const today = day(Math.floor(now / 1000));
  return slots.filter((slot) => day(slot.start) === today);
}

/** min / max / average of a list of priced slots. */
export function stats(slots) {
  if (slots.length === 0) return undefined;
  const prices = slots.map((s) => s.price);
  return {
    min: Math.min(...prices),
    max: Math.max(...prices),
    average: prices.reduce((a, b) => a + b, 0) / prices.length,
  };
}

/**
 * Cheapest run of `hours` consecutive slots starting now or later.
 * @returns {{ start: number, average: number } | undefined}
 */
export function cheapestWindow(slots, hours, now = Date.now()) {
  const nowS = Math.floor(now / 1000);
  const future = slots.filter((slot) => slot.start + HOUR_S > nowS);
  let best;
  for (let i = 0; i + hours <= future.length; i += 1) {
    const run = future.slice(i, i + hours);
    const contiguous = run.every((slot, j) => j === 0 || slot.start === run[j - 1].start + HOUR_S);
    if (!contiguous) continue;
    const average = run.reduce((sum, slot) => sum + slot.price, 0) / hours;
    if (!best || average < best.average) best = { start: run[0].start, average };
  }
  return best;
}
