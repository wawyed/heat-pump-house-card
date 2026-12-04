# Heat Pump House Card

A Home Assistant dashboard card that draws your heat pump as a live diagram: outdoor unit, three-way valve,
heating circuit and hot water store, with animated pipes, defrost, electric power, heat output and COP.

![Heating with a phase change store](https://raw.githubusercontent.com/wawyed/heat-pump-house-card/main/docs/images/phase-change.png)

## Features

- The hot water store can be a **water tank** or a **phase change store**, or you can have none.
- The heating circuit is optional too, and both can be given your own names.
- Anything you don't configure is not drawn.
- Units follow your sensors: °C or °F, L/min, m³/h or gal/min, W or kW, Wh or kWh.
- Tap a value for its details. Optional tap, hold and double-tap actions per area.
- Visual editor.
- Display only: the card changes nothing unless you configure an action and tap it.

Tested on a Samsung EHS monobloc. It should work with any heat pump that provides the sensors.

| Water tank                                                                                             | No store                                                                                                 | Defrost                                                                                                |
| ------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| ![Water tank](https://raw.githubusercontent.com/wawyed/heat-pump-house-card/main/docs/images/tank.png) | ![No store](https://raw.githubusercontent.com/wawyed/heat-pump-house-card/main/docs/images/no-store.png) | ![Defrost](https://raw.githubusercontent.com/wawyed/heat-pump-house-card/main/docs/images/defrost.png) |

<!-- ha-marketplace:exclude-start -->

## Install

### Marketplace

1. Go to **Settings**, **Marketplace** (administrators only).
2. Select **Add from link**, enter `wawyed/heat-pump-house-card` and select **Add**. If asked for a type,
   choose **Dashboard**.
3. Open **Heat Pump House Card**, select **Install**, then **Install** again.
4. Reload your browser.

The Marketplace asks you to connect GitHub if you haven't. It replaced HACS in Home Assistant 2026.11; on an
older version, add the repository to HACS as a custom repository of type **Dashboard**.

This button opens the card directly:

[![Open your Home Assistant instance and open this repository in the Marketplace.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=wawyed&repository=heat-pump-house-card&category=plugin)

### Manual

1. Download `heat-pump-house-card.js` from the latest release into `config/www/`.
2. Add a dashboard resource: URL `/local/heat-pump-house-card.js`, type **JavaScript module**.

<!-- ha-marketplace:exclude-end -->

## Minimum config

You need `compressor_hz` or `power_in` for the card to know that the heat pump is running.

```yaml
type: custom:heat-pump-house-card
entities:
  power_in: sensor.heat_pump_power
  flow_temp: sensor.heat_pump_flow_temperature
  return_temp: sensor.heat_pump_return_temperature
heating: {}
```

## Documentation

All options and examples: <https://wawyed.github.io/heat-pump-house-card/>

## Development

`npm ci`, then `npm test`, `npm run lint`, `npm run typecheck` and `npm run build`. The build writes
`dist/heat-pump-house-card.js`. To see the card with invented data, serve the repository (for example
`python -m http.server`) and open `/preview/`.

## Licence

MIT
