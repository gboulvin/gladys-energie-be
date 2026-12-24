# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.1.0] - 2026-12-17

### Added

- Dynamic price device: current hourly price per kWh (from the Belgian day-ahead spot price and the user's contract formula), cheap-hour indicator, today's lowest, highest and average prices.
- Scene triggers `price_cheap` and `prices_updated`, scene actions `refresh_prices` and `find_cheapest_window`, and the `price_status` dashboard widget.
- Configuration fields for the contract formula, and a "Test the price service" button.
- Manifest and documentation in English, French, German and Spanish; Belgium-only (`countries`), cloud transport.

### Removed

- The template's demonstration devices, weather driver, scene trigger, action and widget.

[Unreleased]: https://github.com/gboulvin/gladys-energie-be/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-energie-be/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-energie-be/releases/tag/v1.1.0
