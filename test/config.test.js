import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, DEFAULT_CONFIG } from '../src/config.js';

test('normalizeConfig returns the defaults when called with no argument', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('normalizeConfig coerces numeric strings coming from a form', () => {
  const config = normalizeConfig({
    coefficient: '1.1',
    fixed_cents: '12.5',
    poll_frequency: '600',
  });
  assert.equal(config.coefficient, 1.1);
  assert.equal(config.fixed_cents, 12.5);
  assert.equal(config.poll_frequency, 600);
});

test('normalizeConfig falls back to the default for garbage', () => {
  assert.equal(normalizeConfig({ vat_percent: 'abc' }).vat_percent, DEFAULT_CONFIG.vat_percent);
});
