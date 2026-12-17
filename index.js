// -----------------------------------------------------------------------------
// Entry point of the Energie.be Gladys integration: SDK wiring only. Handlers
// are registered BEFORE connect(); the logic lives in src/.
// -----------------------------------------------------------------------------

import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { normalizeConfig } from './src/config.js';
import { buildDiscoveredDevices, createPoller } from './src/devices/index.js';
import { getSpotPrices } from './src/prices.js';
import { SCENE_ACTIONS } from './src/scenes.js';
import { WIDGETS, refreshWidgets } from './src/widgets.js';

const gladys = new GladysIntegration();

// Current configuration (hot-reloaded via onConfigUpdated).
let config = normalizeConfig();

gladys.onScanRequest(async () => {
  await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, config));
});

const pollDevice = createPoller();
gladys.onPoll(async (device) => {
  try {
    await pollDevice(gladys, device, config);
    await gladys.setConnectionStatus(true);
  } catch (err) {
    await gladys
      .setConnectionStatus(false, {
        en: 'Cannot read the electricity prices.',
        fr: 'Impossible de lire les prix de l’électricité.',
        de: 'Strompreise können nicht gelesen werden.',
        es: 'No se pueden leer los precios de la electricidad.',
      })
      .catch(() => {});
    throw err;
  }
});

// Manifest action: button of the Configuration screen.
gladys.onAction('test_prices', async () => {
  const slots = await getSpotPrices({ force: true });
  return {
    en: `Price service OK: ${slots.length} hourly prices loaded.`,
    fr: `Service de prix OK : ${slots.length} prix horaires chargés.`,
    de: `Preisdienst OK: ${slots.length} Stundenpreise geladen.`,
    es: `Servicio de precios OK: ${slots.length} precios horarios cargados.`,
  };
});

for (const [actionKey, handler] of Object.entries(SCENE_ACTIONS)) {
  gladys.onSceneAction(actionKey, (fields) => handler(gladys, { fields, config }));
}

for (const [widgetKey, widget] of Object.entries(WIDGETS)) {
  gladys.onWidgetGet(widgetKey, (request) => widget.get(gladys, { ...request, config }));
  gladys.onWidgetAction(widgetKey, (actionKey, params, { settings }) =>
    widget.action(gladys, { actionKey, params, settings, config }),
  );
}

gladys.onConfigUpdated(async (newConfig) => {
  config = normalizeConfig(newConfig);
  refreshWidgets(gladys);
});

gladys.on('connected', async () => {
  try {
    config = normalizeConfig(await gladys.getConfig());
    await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, config));
    refreshWidgets(gladys);
    await gladys.setConnectionStatus(true);
  } catch (err) {
    logger.error('Post-connection initialization failed', err);
    await gladys
      .setConnectionStatus(false, {
        en: 'Initialization failed, check the integration logs.',
        fr: "L'initialisation a échoué, consultez les logs de l'intégration.",
        de: 'Initialisierung fehlgeschlagen, siehe Logs der Integration.',
        es: 'La inicialización falló, consulte los logs de la integración.',
      })
      .catch(() => {});
  }
});

gladys.handleShutdown((signal) => logger.info(`Received ${signal} -> graceful shutdown`));

logger.info('Starting the Energie.be integration...');
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
