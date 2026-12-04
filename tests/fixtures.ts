import { normalizeConfig } from '../src/config';
import type { Hass, HassEntity, States } from '../src/types';

export const ENTITIES = {
  compressor_hz: 'sensor.hz',
  target_hz: 'sensor.thz',
  outside: 'sensor.out',
  defrost: 'binary_sensor.defrost',
  status: 'sensor.status',
  mode: 'sensor.mode',
  flow_temp: 'sensor.flow',
  return_temp: 'sensor.ret',
  flow_rate: 'sensor.rate',
  flow_target: 'sensor.target',
  power_in: 'sensor.pin',
  heat_out: 'sensor.hout',
  cop: 'sensor.cop',
  heat_today: 'sensor.htoday',
  electric_today: 'sensor.etoday',
  valve: 'binary_sensor.valve',
};

/** A phase change store with everything configured. */
export const RAW = {
  type: 'custom:heat-pump-house-card',
  entities: ENTITIES,
  heating: {
    name: 'Heating',
    room_temperature: 'sensor.room',
    room_target: 'climate.heating',
    switch: 'climate.heating',
  },
  store: {
    type: 'phase_change',
    name: 'Hot water',
    temperature: 'sensor.stemp',
    percent: 'sensor.spct',
    energy: 'sensor.skwh',
    element: 'binary_sensor.element',
    switch: 'water_heater.hw',
  },
};

export const TANK = {
  ...RAW,
  store: { type: 'tank', temperature: 'sensor.top', temperature_bottom: 'sensor.bottom' },
};

const VALUES: Record<string, string | number> = {
  'sensor.hz': 34,
  'sensor.thz': 38,
  'sensor.out': 7,
  'binary_sensor.defrost': 'off',
  'sensor.status': 'Heating',
  'sensor.mode': 'Heating',
  'sensor.flow': 33.4,
  'sensor.ret': 29.1,
  'sensor.rate': 8.6,
  'sensor.target': 33,
  'sensor.pin': 460,
  'sensor.hout': 1920,
  'sensor.cop': 4.17,
  'sensor.htoday': 11.0,
  'sensor.etoday': 3.2,
  'binary_sensor.valve': 'off',
  'sensor.room': 21.7,
  'climate.heating': 'heat',
  'sensor.stemp': 56.57,
  'sensor.spct': 63,
  'sensor.skwh': 5.184,
  'binary_sensor.element': 'off',
  'water_heater.hw': 'off',
  'sensor.top': 55,
  'sensor.bottom': 30,
};

export interface HassOptions {
  units?: Record<string, string>;
  attributes?: Record<string, Record<string, unknown>>;
  systemUnit?: string;
}

/** Heating state, with overrides keyed by entity id. */
export function hass(over: Record<string, string | number> = {}, options: HassOptions = {}): Hass {
  const states: States = {};
  for (const [id, state] of Object.entries({ ...VALUES, ...over })) {
    const unit = options.units?.[id];
    const entity: HassEntity = {
      entity_id: id,
      state: String(state),
      attributes: { ...(unit ? { unit_of_measurement: unit } : {}), ...options.attributes?.[id] },
    };
    states[id] = entity;
  }
  return { states, config: { unit_system: { temperature: options.systemUnit ?? '°C' } } };
}

export const allUnavailable = () =>
  hass(Object.fromEntries(Object.keys(VALUES).map((k) => [k, 'unavailable'])));

/** RAW with top-level blocks replaced; `undefined` removes a block. */
export function raw(over: Record<string, unknown> = {}, base: Record<string, unknown> = RAW) {
  return Object.fromEntries(Object.entries({ ...base, ...over }).filter(([, v]) => v !== undefined));
}

export const config = (over: Record<string, unknown> = {}, base: Record<string, unknown> = RAW) =>
  normalizeConfig(raw(over, base));

export const entities = (over: Record<string, string | undefined>) => ({
  entities: Object.fromEntries(Object.entries({ ...ENTITIES, ...over }).filter(([, v]) => v !== undefined)),
});
