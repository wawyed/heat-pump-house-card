# Examples

Replace the entity ids with your own.

## Water tank and radiators

![Water tank](images/tank.png)

```yaml
type: custom:heat-pump-house-card
entities:
  compressor_hz: sensor.heat_pump_compressor_frequency
  outside: sensor.heat_pump_outside_temperature
  defrost: binary_sensor.heat_pump_defrost
  flow_temp: sensor.heat_pump_flow_temperature
  return_temp: sensor.heat_pump_return_temperature
  flow_rate: sensor.heat_pump_flow_rate
  power_in: sensor.heat_pump_power
  heat_out: sensor.heat_pump_heat_output
  cop: sensor.heat_pump_cop
  valve: binary_sensor.heat_pump_hot_water_valve
heating:
  name: Radiators
  room_temperature: sensor.living_room_temperature
  room_target: climate.living_room
  switch: climate.living_room
store:
  type: tank
  temperature: sensor.tank_top_temperature
  temperature_bottom: sensor.tank_bottom_temperature
  target: water_heater.hot_water
  element: binary_sensor.immersion_heater
  switch: water_heater.hot_water
```

## Phase change store

![Phase change store](images/phase-change.png)

```yaml
type: custom:heat-pump-house-card
entities:
  power_in: sensor.heat_pump_power
  valve: binary_sensor.heat_pump_hot_water_valve
heating: {}
store:
  type: phase_change
  name: Heat battery
  percent: sensor.heat_battery_charge
  energy: sensor.heat_battery_energy
  temperature: sensor.heat_battery_temperature
```

## No store

![No store](images/no-store.png)

```yaml
type: custom:heat-pump-house-card
entities:
  compressor_hz: sensor.heat_pump_compressor_frequency
  flow_temp: sensor.heat_pump_flow_temperature
  return_temp: sensor.heat_pump_return_temperature
heating:
  room_temperature: sensor.living_room_temperature
```

## A valve that reports text

```yaml
type: custom:heat-pump-house-card
entities:
  power_in: sensor.heat_pump_power
  valve: sensor.heat_pump_operating_mode
valve_store_state: [dhw, hot water]
heating: {}
store:
  type: tank
  temperature: sensor.tank_temperature
```

## Samsung EHS

For the [ha-samsungehs](https://github.com/pantherale0/ha-samsungehs) integration, checked against the entity
names in its version 1.3.2. It needs no helpers. `100000` is the outdoor unit and `200000` the indoor unit;
check the ids on your own system.

```yaml
type: custom:heat-pump-house-card
entities:
  compressor_hz: sensor.100000_compressor_frequency
  target_hz: sensor.100000_target_compressor_frequency
  outside: sensor.100000_outdoor_temperature
  defrost: binary_sensor.100000_defrost
  flow_temp: sensor.200000_leaving_water_temperature
  return_temp: sensor.200000_return_water_temperature
  flow_rate: sensor.200000_flow_rate
  flow_target: sensor.200000_water_law_target_temperature
  power_in: sensor.100000_power_usage
  heat_out: sensor.100000_power_generation
  cop: sensor.100000_outdoor_cop
  valve: sensor.200000_3_way_valve
valve_store_state: tank
heating:
  room_temperature: sensor.200000_room_temperature
  room_target: climate.200000_central_heating
  switch: climate.200000_central_heating
store:
  type: tank
  temperature: sensor.200000_dhw_tank_temperature
  target: water_heater.200000_hot_water
  element: binary_sensor.200000_booster_heater_on
  switch: water_heater.200000_hot_water
```

- **Target:** the thermostat's target is a room temperature only if your heat pump controls by room
  temperature. With a water law it is an offset, so remove `room_target`.
- **Power, heat and COP** are the unit's own figures. Use an electricity meter or heat meter instead if you
  have one.
- **Today's totals** are not included, because the integration's energy sensors are lifetime totals. Add
  daily [utility meter](https://www.home-assistant.io/integrations/utility_meter/) helpers and set
  `heat_today` and `electric_today`.
- **No hot water cylinder:** remove `store`, `valve` and `valve_store_state`.
