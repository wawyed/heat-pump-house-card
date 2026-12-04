export interface HassEntity {
  entity_id: string;
  state: string;
  attributes: Record<string, unknown>;
}

export type States = Record<string, HassEntity | undefined>;

export interface Hass {
  states: States;
  config?: { unit_system?: { temperature?: string } };
  themes?: { darkMode?: boolean };
}

export const ENTITY_KEYS = [
  'compressor_hz',
  'target_hz',
  'outside',
  'defrost',
  'status',
  'mode',
  'flow_temp',
  'return_temp',
  'flow_rate',
  'flow_target',
  'power_in',
  'heat_out',
  'cop',
  'heat_today',
  'electric_today',
  'valve',
] as const;

export type EntityKey = (typeof ENTITY_KEYS)[number];

export interface HeatingConfig {
  name: string;
  room_temperature?: string;
  room_target?: string;
  switch?: string;
}

export type StoreType = 'tank' | 'phase_change';

export interface StoreConfig {
  type: StoreType;
  name: string;
  temperature?: string;
  temperature_bottom?: string;
  target?: string;
  percent?: string;
  energy?: string;
  element?: string;
  switch?: string;
}

export const AREA_NAMES = [
  'unit',
  'pipes',
  'heating',
  'store',
  'stats',
  'heating_switch',
  'store_switch',
] as const;

export type AreaName = (typeof AREA_NAMES)[number];

export type AreaConfig = Record<string, unknown>;

/** The YAML config after validation. */
export interface Config {
  entities: Partial<Record<EntityKey, string>>;
  /** Lower case. */
  valveStoreStates: string[];
  heating?: HeatingConfig;
  store?: StoreConfig;
  areas: Partial<Record<AreaName, AreaConfig>>;
  statusColors: Record<string, string>;
}

export type Branch = 'heating' | 'store';

export type TextKey =
  | 'hz'
  | 'outside'
  | 'flow'
  | 'ret'
  | 'rate'
  | 'dt'
  | 'flowTarget'
  | 'room'
  | 'roomTarget'
  | 'heatingMean'
  | 'storeCharge'
  | 'storeTemp'
  | 'storeTempBottom'
  | 'storeTarget'
  | 'powerIn'
  | 'heatOut'
  | 'cop'
  | 'heatToday'
  | 'elecToday'
  | 'copToday';

/** What to draw, worked out from the states. */
export interface Model {
  mode: string;
  status: string | null;
  statusColor: string | null;
  hzParts: { now: string; target: string } | null;
  running: boolean;
  flowing: boolean;
  /** L/min, for the animation speed. */
  rate: number;
  branch: Branch | null;
  defrost: boolean;
  copOk: boolean;
  heatingMeanOk: boolean;
  heatNegative: boolean;
  element: boolean;
  heatingOn: boolean | null;
  storeOn: boolean | null;
  /** 0..1; null when no charge sensor is configured. */
  storeFill: number | null;
  /** The configured tank readings, top then bottom, in °C. */
  tankTempsC: (number | null)[];
  text: Record<TextKey, string>;
}
