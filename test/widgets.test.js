import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { buildDiscoveredDevices } from '../src/devices/index.js';
import { resetMemory } from '../src/devices/dynamicPrice.js';
import { PRICE_STATUS_WIDGET, WIDGETS } from '../src/widgets.js';
import { normalizeConfig } from '../src/config.js';
import { seedPrices } from './helpers.js';

const gladys = createFakeGladys();
const config = normalizeConfig();
const widget = WIDGETS[PRICE_STATUS_WIDGET];

test('the price_status content is valid and its live tile references a published feature', async () => {
  resetMemory();
  await seedPrices([100, 100, 100, 100]);
  const content = await widget.get(gladys, {
    settings: {},
    language: 'en',
    units: 'metric',
    config,
  });
  assert.deepEqual(validateWidgetContent(content), []);
  const featureIds = new Set(
    buildDiscoveredDevices(gladys, config).flatMap((d) => d.features.map((f) => f.external_id)),
  );
  const tile = content.components.find((c) => c.device_feature);
  assert.ok(featureIds.has(tile.device_feature));
});

test('the refresh button is handled and answers a toast', async () => {
  resetMemory();
  await seedPrices([100, 100, 100]);
  const message = await widget.action(gladys, { actionKey: 'refresh', params: {}, config });
  assert.ok(message.en && message.fr && message.de && message.es);
  await assert.rejects(widget.action(gladys, { actionKey: 'nope', params: {}, config }));
});
