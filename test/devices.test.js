import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEVICE_POLL_FREQUENCIES } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import {
  DEVICE_BLUEPRINTS,
  buildDiscoveredDevices,
  createPoller,
  findBlueprintByDevice,
} from '../src/devices/index.js';
import {
  PRICES_UPDATED_TRIGGER,
  PRICE_CHEAP_TRIGGER,
  dynamicPrice,
  resetMemory,
} from '../src/devices/dynamicPrice.js';
import { normalizeConfig } from '../src/config.js';
import { seedPrices } from './helpers.js';

const config = normalizeConfig({ vat_percent: 0, cheap_threshold: 0.05 });

test('Gladys accepts the discovery payload', async () => {
  const gladys = createFakeGladys();
  await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, config));
  assert.equal(gladys.fake.discoveredDevices.length, DEVICE_BLUEPRINTS.length);
});

test('every feature carries the columns Gladys needs to create it', () => {
  const gladys = createFakeGladys();
  for (const device of buildDiscoveredDevices(gladys, config)) {
    assert.equal(device.poll_frequency, DEVICE_POLL_FREQUENCIES.EVERY_MINUTES);
    for (const feature of device.features) {
      assert.ok(feature.name);
      assert.ok(Number.isFinite(feature.min) && Number.isFinite(feature.max));
      assert.ok(feature.min <= feature.max);
      assert.equal(typeof feature.read_only, 'boolean');
      assert.equal(typeof feature.has_feedback, 'boolean');
    }
  }
});

test('onPoll publishes the price states', async () => {
  resetMemory();
  await seedPrices([100, 40, 80]);
  const gladys = createFakeGladys();
  await dynamicPrice.onPoll(gladys, config);
  const ids = gladys.externalIds('dynamic-price', 'be-hourly');
  assert.equal(gladys.fake.lastState(ids.feature('current-price')), 0.04);
  assert.equal(gladys.fake.lastState(ids.feature('is-cheap')), 1);
  assert.equal(gladys.fake.lastState(ids.feature('min-today')) <= 0.04, true);
});

test('price_cheap fires once, on the transition to cheap', async () => {
  resetMemory();
  const gladys = createFakeGladys();
  await seedPrices([100, 200, 300]); // current hour = 200 -> 0.2, not cheap
  await dynamicPrice.onPoll(gladys, config);
  assert.equal(gladys.fake.sceneEvents.length, 0);
  await seedPrices([100, 20, 300]); // now cheap
  await dynamicPrice.onPoll(gladys, config);
  await dynamicPrice.onPoll(gladys, config);
  const cheap = gladys.fake.sceneEvents.filter((e) => e.key === PRICE_CHEAP_TRIGGER);
  assert.equal(cheap.length, 1);
  assert.equal(cheap[0].data.price, 0.02);
});

test('prices_updated fires when later slots appear', async () => {
  resetMemory();
  const gladys = createFakeGladys();
  await seedPrices([100, 100, 100]);
  await dynamicPrice.onPoll(gladys, config);
  await seedPrices([100, 100, 100, 100, 100]);
  await dynamicPrice.onPoll(gladys, config);
  assert.equal(gladys.fake.sceneEvents.filter((e) => e.key === PRICES_UPDATED_TRIGGER).length, 1);
});

test('the poller honours poll_frequency and routes to the blueprint', async () => {
  resetMemory();
  await seedPrices([100, 100, 100]);
  const gladys = createFakeGladys();
  const [device] = buildDiscoveredDevices(gladys, config);
  assert.equal(findBlueprintByDevice(gladys, device), dynamicPrice);
  const poll = createPoller();
  assert.equal(await poll(gladys, device, config), true);
  assert.equal(await poll(gladys, device, config), false, 'skipped, not due');
  assert.equal(await poll(gladys, { external_id: 'nope' }, config), false);
});
