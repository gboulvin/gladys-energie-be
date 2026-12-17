// -----------------------------------------------------------------------------
// Dashboard widget: current price, today's range and whether it is cheap.
// Declarative content only (no HTML): the core renders it.
// -----------------------------------------------------------------------------

import {
  createLogger,
  DEVICE_FEATURE_CATEGORIES,
  WIDGET_COLORS,
} from '@gladysassistant/integration-sdk';
import { dynamicPrice, refreshPrices } from './devices/dynamicPrice.js';
import { cheapestWindow, currentSlot, stats, todaySlots } from './prices.js';

const logger = createLogger({ name: 'widgets' });

export const PRICE_STATUS_WIDGET = 'price_status';
const ACTIONS = { REFRESH: 'refresh' };

const fmt = (price) => `${price.toFixed(3)} €/kWh`;
const hourOf = (startS) =>
  new Date(startS * 1000).toLocaleTimeString('fr-BE', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Europe/Brussels',
  });

export const WIDGETS = {
  [PRICE_STATUS_WIDGET]: {
    async get(gladys, { config }) {
      logger.debug(`onWidgetGet <- ${PRICE_STATUS_WIDGET}`);
      const { slots } = await refreshPrices(gladys, config);
      const slot = currentSlot(slots);
      const today = stats(todaySlots(slots));
      const best = cheapestWindow(slots, 1);
      const cheap = slot.price <= config.cheap_threshold;
      const currentFeature = dynamicPrice
        .buildDevice(gladys, config)
        .features.find((f) => f.category === DEVICE_FEATURE_CATEGORIES.CURRENCY).external_id;
      return {
        ttl_seconds: 300,
        components: [
          {
            type: 'value',
            label: {
              en: 'Price now',
              fr: 'Prix actuel',
              de: 'Aktueller Preis',
              es: 'Precio actual',
            },
            icon: 'zap',
            device_feature: currentFeature,
          },
          {
            type: 'status',
            items: [
              {
                label: { en: 'Hour', fr: 'Heure', de: 'Stunde', es: 'Hora' },
                icon: 'clock',
                value: cheap
                  ? { en: 'Cheap', fr: 'Bon marché', de: 'Günstig', es: 'Barata' }
                  : { en: 'Normal', fr: 'Normale', de: 'Normal', es: 'Normal' },
                color: cheap ? WIDGET_COLORS.SUCCESS : WIDGET_COLORS.NEUTRAL,
              },
              {
                label: { en: 'Lowest today', fr: 'Min du jour', de: 'Tagestief', es: 'Mínimo hoy' },
                icon: 'trending-down',
                value: fmt(today.min),
                color: WIDGET_COLORS.INFO,
              },
              {
                label: {
                  en: 'Highest today',
                  fr: 'Max du jour',
                  de: 'Tageshoch',
                  es: 'Máximo hoy',
                },
                icon: 'trending-up',
                value: fmt(today.max),
                color: WIDGET_COLORS.WARNING,
              },
              ...(best
                ? [
                    {
                      label: {
                        en: 'Next cheapest hour',
                        fr: 'Prochaine heure la moins chère',
                        de: 'Nächste günstigste Stunde',
                        es: 'Próxima hora más barata',
                      },
                      icon: 'calendar',
                      value: `${hourOf(best.start)} (${fmt(best.average)})`,
                      color: WIDGET_COLORS.SUCCESS,
                    },
                  ]
                : []),
            ],
          },
          {
            type: 'button',
            label: { en: 'Refresh', fr: 'Actualiser', de: 'Aktualisieren', es: 'Actualizar' },
            icon: 'refresh-cw',
            style: 'secondary',
            action: { key: ACTIONS.REFRESH },
          },
        ],
      };
    },

    async action(gladys, { actionKey, config }) {
      logger.info(`onWidgetAction <- ${PRICE_STATUS_WIDGET}.${actionKey}`);
      if (actionKey === ACTIONS.REFRESH) {
        await refreshPrices(gladys, config, { force: true });
        return {
          en: 'Prices refreshed.',
          fr: 'Prix actualisés.',
          de: 'Preise aktualisiert.',
          es: 'Precios actualizados.',
        };
      }
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

/** Ask the core to re-pull every widget now. */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
