import type { Config, HeatingConfig, StoreConfig } from './types';

type Obj = Record<string, unknown>;

const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);

function fail(message: string): never {
  throw new Error(`heat-pump-house-card: ${message}`);
}

/** A mapping block; empty ("heating:") counts as {}. */
function block(v: unknown, name: string): Obj {
  if (v === null || v === undefined) return {};
  return isObj(v) ? v : fail(`"${name}" must be a mapping`);
}

/** Only the non-empty string values, so a cleared field is the same as an absent one. */
function strings(v: Obj): Record<string, string> {
  return Object.fromEntries(
    Object.entries(v).filter((e): e is [string, string] => typeof e[1] === 'string' && e[1] !== ''),
  );
}

/** YAML reads an unquoted on/off as a boolean. */
const stateName = (v: unknown) => (v === true ? 'on' : v === false ? 'off' : String(v)).toLowerCase();

function valveStates(v: unknown): string[] {
  const list = (Array.isArray(v) ? v : [v]).filter((s) => s !== undefined && s !== null && s !== '');
  return list.length ? list.map(stateName) : ['on'];
}

function heating(v: unknown): HeatingConfig {
  return { name: 'Heating', ...strings(block(v, 'heating')) };
}

function store(v: unknown): StoreConfig {
  const s = strings(block(v, 'store'));
  const type = s.type;
  if (type !== 'tank' && type !== 'phase_change') fail('"store.type" must be "tank" or "phase_change"');
  return { name: 'Hot water', ...s, type };
}

export function normalizeConfig(raw: unknown): Config {
  if (!isObj(raw)) fail('the configuration must be a mapping');
  return {
    entities: strings(block(raw.entities, 'entities')),
    valveStoreStates: valveStates(raw.valve_store_state),
    heating: 'heating' in raw ? heating(raw.heating) : undefined,
    store: 'store' in raw ? store(raw.store) : undefined,
    areas: block(raw.areas, 'areas') as Config['areas'],
    statusColors: block(raw.status_colors, 'status_colors') as Record<string, string>,
  };
}
