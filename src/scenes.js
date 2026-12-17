// -----------------------------------------------------------------------------
// Scene actions, declared in the manifest `scene_actions` and keyed the same.
// Throwing fails this action only; resolved outputs are scalars declared in
// the manifest.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { refreshPrices } from './devices/dynamicPrice.js';
import { cheapestWindow } from './prices.js';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  // Force a fresh download of the prices and republish the states.
  async refresh_prices(gladys, { config }) {
    logger.info('Scene action refresh_prices');
    const { current, cheap } = await refreshPrices(gladys, config, { force: true });
    return { price: Math.round(current * 10000) / 10000, cheap };
  },

  // Find the cheapest run of N consecutive hours from now.
  async find_cheapest_window(gladys, { fields, config }) {
    const hours = Math.max(1, Math.min(24, Math.round(Number(fields.hours ?? 1))));
    logger.info(`Scene action find_cheapest_window <- ${hours} h`);
    const { slots } = await refreshPrices(gladys, config);
    const window = cheapestWindow(slots, hours);
    if (!window) {
      return { found: false, start_hour: -1, average_price: 0, starts_in_hours: -1 };
    }
    // ceil: a slot starting at the next full hour is "in 1 h" whatever the minute.
    const startsInHours = Math.max(0, Math.ceil((window.start * 1000 - Date.now()) / 3_600_000));
    return {
      found: true,
      start_hour: Number(
        new Date(window.start * 1000).toLocaleString('en-GB', {
          hour: '2-digit',
          hour12: false,
          timeZone: 'Europe/Brussels',
        }),
      ),
      average_price: Math.round(window.average * 10000) / 10000,
      starts_in_hours: startsInHours,
    };
  },
};
