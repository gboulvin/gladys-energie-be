import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { resetMemory } from '../src/devices/dynamicPrice.js';
import { normalizeConfig } from '../src/config.js';
import { seedPrices } from './helpers.js';

const config = normalizeConfig({ vat_percent: 0 });

test('refresh_prices returns the current price and cheap flag', async () => {
  resetMemory();
  await seedPrices([100, 50, 90]);
  const out = await SCENE_ACTIONS.refresh_prices(createFakeGladys(), { config, fields: {} });
  assert.equal(out.price, 0.05);
  assert.equal(out.cheap, true);
});

test('find_cheapest_window finds the cheapest run, or reports none', async () => {
  resetMemory();
  await seedPrices([100, 50, 10, 20, 90]);
  const gladys = createFakeGladys();
  const out = await SCENE_ACTIONS.find_cheapest_window(gladys, { config, fields: { hours: 2 } });
  assert.equal(out.found, true);
  assert.equal(out.average_price, 0.015);
  assert.equal(out.starts_in_hours, 1);
  assert.ok(out.start_hour >= 0 && out.start_hour <= 23);
  const none = await SCENE_ACTIONS.find_cheapest_window(gladys, { config, fields: { hours: 24 } });
  assert.equal(none.found, false);
});
