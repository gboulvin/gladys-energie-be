// Deterministic prices for the tests: the global fetch is replaced, so even a
// forced refresh never touches the network.
import { resetPriceCache } from '../src/prices.js';

export async function seedPrices(spots, now = Date.now()) {
  resetPriceCache();
  const first = Math.floor(now / 1000 / 3600) * 3600 - 3600;
  globalThis.fetch = async () => ({
    ok: true,
    json: async () => ({
      unix_seconds: spots.map((_, i) => first + i * 3600),
      price: spots,
    }),
  });
}
