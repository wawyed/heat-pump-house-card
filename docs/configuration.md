# Configuration

Everything is optional. A value is drawn only when its entity is configured. A configured entity that is
`unavailable` or `unknown` shows `–`.

The visual editor covers the single-value options. `areas` and `status_colors` are set in YAML.

## `entities`: the heat pump

| Key              | What it is                       | Drawn as                                                                       |
| ---------------- | -------------------------------- | ------------------------------------------------------------------------------ |
| `compressor_hz`  | Compressor frequency             | Inside the unit; above 0 means running                                         |
| `target_hz`      | Target compressor frequency      | `34 → 38 Hz` while the speed is changing                                       |
| `outside`        | Outside air temperature          | Above the unit                                                                 |
| `defrost`        | On/off sensor, `on` = defrosting | Blue unit and pipes                                                            |
| `status`         | Any text sensor                  | On the unit; coloured by keyword. Without it, `DEFROST` shows during a defrost |
| `mode`           | Any sensor                       | Only read out by screen readers                                                |
| `flow_temp`      | Flow temperature                 | On the flow pipe                                                               |
| `return_temp`    | Return temperature               | On the return pipe; with `flow_temp` also ΔT                                   |
| `flow_rate`      | Flow rate                        | Under the flow temperature; sets the speed of the pipes                        |
| `flow_target`    | Target flow temperature          | `target …`                                                                     |
| `power_in`       | Electric power (W, kW or MW)     | Below the unit                                                                 |
| `heat_out`       | Heat output (W, kW or MW)        | On the flow pipe; negative during a defrost                                    |
| `cop`            | Current COP                      | The COP box, while running and not defrosting                                  |
| `heat_today`     | Heat made today (Wh, kWh or MWh) | `HEAT TODAY`                                                                   |
| `electric_today` | Electricity used today           | `ELECTRICITY TODAY`; with `heat_today` also today's COP                        |
| `valve`          | Three-way valve                  | Which circuit is lit                                                           |

You need `compressor_hz` or `power_in`: without both the unit never counts as running, so heat output and COP
show `–`. With only `power_in`, the unit counts as running above 100 W. Without `flow_rate`, the pipes move
whenever the unit is running.

## `valve_store_state`

The state, or list of states, of `valve` that means "water to the store". Default `on`. Case is ignored; any
other state means the water goes to the heating circuit.

```yaml
valve_store_state: [dhw, tank]
```

## `heating`: the heating circuit

Leave the block out to draw no heating circuit. `heating: {}` draws it with no values.

| Key                | What it is                                      | Default   |
| ------------------ | ----------------------------------------------- | --------- |
| `name`             | Title of the box (cut with `…` if too wide)     | `Heating` |
| `room_temperature` | Room temperature                                |           |
| `room_target`      | A thermostat (its setpoint) or a sensor         |           |
| `switch`           | Power icon: any state except `off` counts as on |           |

With `flow_temp` and `return_temp`, the box also shows their average while water goes to the circuit.

## `store`: the hot water store

Leave the block out if there is no store: the valve and the second pipe run are then not drawn.

| Key                  | Type           | What it is                                            |
| -------------------- | -------------- | ----------------------------------------------------- |
| `type`               | both           | **Required**: `tank` or `phase_change`                |
| `name`               | both           | Title (cut with `…` if too wide). Default `Hot water` |
| `temperature`        | both           | Store temperature; for a tank, the top reading        |
| `temperature_bottom` | `tank`         | Bottom reading                                        |
| `target`             | `tank`         | Set temperature: a water heater, thermostat or sensor |
| `percent`            | `phase_change` | Charge, 0 to 100, drawn as a bar                      |
| `energy`             | `phase_change` | Energy stored (Wh, kWh or MWh)                        |
| `element`            | both           | On/off sensor for an immersion or booster element     |
| `switch`             | both           | Power icon: any state except `off` counts as on       |

A tank shows a small cylinder beside its readings: the upper half takes the top temperature, the lower half
the bottom one, from blue at 20 °C to red at 60 °C. With one reading it is a single colour.

## Which circuit is lit

| Store             | `valve`        | Result                                                                                             |
| ----------------- | -------------- | -------------------------------------------------------------------------------------------------- |
| none              |                | The heating circuit                                                                                |
| yes               | configured     | The store when the state matches `valve_store_state`, otherwise heating; neither while unavailable |
| yes, with heating | not configured | Neither                                                                                            |
| yes, no heating   | not configured | The store                                                                                          |

## Units

Temperatures use each sensor's own unit, or your Home Assistant unit system if it has none. Flow rate keeps the
sensor's unit (L/min, m³/h or gal/min; others are treated as L/min). Power switches between W and kW by itself.

## `areas`: taps

Each area takes Home Assistant's `tap_action`, `hold_action` and `double_tap_action`, plus an `entity` for
`more-info`. Areas: `unit`, `pipes`, `heating`, `store`, `stats` (the COP box), `heating_switch`,
`store_switch`. A tap on a value always opens that value.

```yaml
type: custom:heat-pump-house-card
entities:
  power_in: sensor.heat_pump_power
store:
  type: tank
  temperature: sensor.tank_temperature
areas:
  store:
    tap_action:
      action: navigate
      navigation_path: /lovelace/hot-water
    hold_action:
      action: perform-action
      perform_action: input_boolean.turn_on
      target:
        entity_id: input_boolean.boost_hot_water
      confirmation:
        text: Boost the hot water?
```

## `status_colors`

Status text is coloured by keyword. Override a colour for an exact status:

```yaml
status_colors:
  Silent mode: "#9575cd"
```
