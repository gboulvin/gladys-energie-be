// -----------------------------------------------------------------------------
// Device type: DYNAMIC PRICE
// One virtual device exposing the current hourly retail price of a dynamic
// contract, whether the hour is cheap, and today's min / max / average.
// Fires the `price_cheap` and `prices_updated` scene triggers while polling.
// -----------------------------------------------------------------------------

import {
  createLogger,
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';
import { currentSlot, getSpotPrices, stats, todaySlots, withRetail } from '../prices.js';

const DEVICE_TYPE = 'dynamic-price';
const logger = createLogger({ name: DEVICE_TYPE });

// Stable id of the single virtual device (Belgium, hourly contract).
const PLATFORM_DEVICE_ID = 'be-hourly';

const FEATURE = {
  CURRENT: 'current-price',
  CHEAP: 'is-cheap',
  MIN: 'min-today',
  MAX: 'max-today',
  AVERAGE: 'average-today',
};

// Scene trigger keys, as declared in the manifest (forever: scenes store them).
export const PRICE_CHEAP_TRIGGER = 'price_cheap';
export const PRICES_UPDATED_TRIGGER = 'prices_updated';

// Edge detection state: events fire on a transition, never on every poll.
const memory = { cheap: undefined, lastSlotStart: undefined, lastFirstSlot: undefined };

export function resetMemory() {
  memory.cheap = undefined;
  memory.lastSlotStart = undefined;
  memory.lastFirstSlot = undefined;
}

const priceFeature = (ids, key, name) => ({
  name,
  external_id: ids.feature(key),
  category: DEVICE_FEATURE_CATEGORIES.CURRENCY,
  type: DEVICE_FEATURE_TYPES.CURRENCY.DECIMAL,
  unit: DEVICE_FEATURE_UNITS.EURO,
  min: -10,
  max: 10,
  read_only: true,
  has_feedback: false,
  keep_history: true,
});

export const dynamicPrice = {
  key: DEVICE_TYPE,
  sceneTriggers: [PRICE_CHEAP_TRIGGER, PRICES_UPDATED_TRIGGER],

  deviceExternalId(gladys) {
    return gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID).device;
  },

  buildDevice(gladys) {
    const ids = gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID);
    return {
      name: 'Energie.be dynamic price (€/kWh)',
      external_id: ids.device,
      should_poll: true,
      poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
      features: [
        priceFeature(ids, FEATURE.CURRENT, 'Current price per kWh'),
        {
          name: 'Cheap hour',
          external_id: ids.feature(FEATURE.CHEAP),
          category: DEVICE_FEATURE_CATEGORIES.SWITCH,
          type: DEVICE_FEATURE_TYPES.SWITCH.BINARY,
          min: 0,
          max: 1,
          read_only: true,
          has_feedback: false,
          keep_history: true,
        },
        priceFeature(ids, FEATURE.MIN, "Today's lowest price"),
        priceFeature(ids, FEATURE.MAX, "Today's highest price"),
        priceFeature(ids, FEATURE.AVERAGE, "Today's average price"),
      ],
    };
  },

  async onPoll(gladys, config) {
    await refreshPrices(gladys, config, { force: false });
  },
};

/**
 * Read the prices, publish the states and fire the triggers on transitions.
 * @returns {Promise<{ current: number, cheap: boolean, slots: object[] }>}
 */
export async function refreshPrices(gladys, config, { force = false, now = Date.now() } = {}) {
  const ids = gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID);
  const slots = withRetail(await getSpotPrices({ force, now }), config);
  const slot = currentSlot(slots, now);
  if (!slot) {
    throw new Error('No price published for the current hour');
  }
  const today = stats(todaySlots(slots, now));
  const cheap = slot.price <= config.cheap_threshold;
  logger.info(`Current price ${slot.price.toFixed(4)} €/kWh (cheap: ${cheap})`);

  await gladys.publishStates([
    { device_feature_external_id: ids.feature(FEATURE.CURRENT), state: slot.price },
    { device_feature_external_id: ids.feature(FEATURE.CHEAP), state: cheap ? 1 : 0 },
    { device_feature_external_id: ids.feature(FEATURE.MIN), state: today.min },
    { device_feature_external_id: ids.feature(FEATURE.MAX), state: today.max },
    { device_feature_external_id: ids.feature(FEATURE.AVERAGE), state: today.average },
  ]);

  // Events on the transition only (the core admits 300 events/minute).
  if (cheap && memory.cheap === false) {
    await gladys.publishSceneEvent(PRICE_CHEAP_TRIGGER, {
      device: ids.device,
      price: slot.price,
      threshold: config.cheap_threshold,
    });
  }
  memory.cheap = cheap;

  // New day-ahead data = the last published slot moved forward.
  const lastStart = slots.at(-1).start;
  if (memory.lastSlotStart !== undefined && lastStart > memory.lastSlotStart) {
    await gladys.publishSceneEvent(PRICES_UPDATED_TRIGGER, {
      device: ids.device,
      slots: slots.length,
      lowest: today.min,
      highest: today.max,
    });
  }
  memory.lastSlotStart = lastStart;

  return { current: slot.price, cheap, slots };
}
