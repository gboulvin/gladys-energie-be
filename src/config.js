// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the manifest
// `config_schema`. Defaults MUST stay consistent with the manifest `default`s
// (test/manifest.test.js checks it).
// -----------------------------------------------------------------------------

export const DEFAULT_CONFIG = {
  // Retail price = (spot price * coefficient + fixed supplement) * (1 + VAT).
  // The supplier's exact formula is in the user's contract: these three values
  // let everyone enter their own.
  coefficient: 1,
  fixed_cents: 0, // c€/kWh added to the spot price (margin, grid, levies...)
  vat_percent: 21,
  // A slot is "cheap" when its retail price (€/kWh) is at or below this.
  cheap_threshold: 0.15,
  // Seconds between two refreshes (Gladys polls once a minute at most).
  poll_frequency: 300,
};

const toNumber = (value, fallback) => {
  const number = Number(value ?? fallback);
  return Number.isFinite(number) ? number : fallback;
};

/**
 * Merge the user config with the defaults, forcing numeric types.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    coefficient: toNumber(raw.coefficient, DEFAULT_CONFIG.coefficient),
    fixed_cents: toNumber(raw.fixed_cents, DEFAULT_CONFIG.fixed_cents),
    vat_percent: toNumber(raw.vat_percent, DEFAULT_CONFIG.vat_percent),
    cheap_threshold: toNumber(raw.cheap_threshold, DEFAULT_CONFIG.cheap_threshold),
    poll_frequency: toNumber(raw.poll_frequency, DEFAULT_CONFIG.poll_frequency),
  };
}
