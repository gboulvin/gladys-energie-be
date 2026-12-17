# Energie.be

Hourly dynamic electricity prices for Belgium, in Gladys.

The integration reads the Belgian day-ahead spot prices (free public Energy-Charts API, no account) and turns them into **your** price per kWh with the formula of your dynamic contract. It is not an official Energie.be service: check the formula against your contract.

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **Energie.be** and click **Install**.
3. Wait for the container to start, then open the **Configuration** tab.

## Configuration

- **Spot coefficient**, **Fixed supplement (c€/kWh)** and **VAT (%)**: price = (spot × coefficient + supplement) × (1 + VAT).
- **Cheap threshold (€/kWh)**: an hour at or below it is "cheap".
- **Refresh interval**: one minute minimum. The **Test the price service** button checks the connection.

Then open the **Discovery** tab and add the **Energie.be dynamic price** device.

## Usage

The device exposes the current price per kWh, a "cheap hour" indicator, and today's lowest, highest and average prices. Prices of the next day appear once published (usually early afternoon).

## Scenes and dashboards

- Triggers: **Price becomes cheap** (fired once, when the hour turns cheap) and **New prices published**.
- Actions: **Refresh the prices** and **Find the cheapest hours** (cheapest run of N consecutive hours, with start hour, delay and average price as outputs).
- Widget **Electricity price**: current price, cheap or normal hour, today's range, next cheapest hour, and a refresh button.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-energie-be/issues).
