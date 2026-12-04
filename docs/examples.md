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
