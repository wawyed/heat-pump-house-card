import { html, LitElement, nothing } from 'lit';
import { ENTITY_KEYS, type Hass, type StoreType } from './types';

type Obj = Record<string, unknown>;

interface Field {
  name: string;
  selector: object;
}

const HEATING_KEYS = ['name', 'room_temperature', 'room_target', 'switch'];
const STORE_KEYS: Record<StoreType, string[]> = {
  tank: ['name', 'temperature', 'temperature_bottom', 'target', 'element', 'switch'],
  phase_change: ['name', 'temperature', 'percent', 'energy', 'element', 'switch'],
};

const LABELS: Record<string, string> = {
  'entities.compressor_hz': 'Compressor frequency',
  'entities.target_hz': 'Target compressor frequency',
  'entities.outside': 'Outside temperature',
  'entities.defrost': 'Defrost',
  'entities.status': 'Status text',
  'entities.mode': 'Mode (for screen readers)',
  'entities.flow_temp': 'Flow temperature',
  'entities.return_temp': 'Return temperature',
  'entities.flow_rate': 'Flow rate',
  'entities.flow_target': 'Target flow temperature',
  'entities.power_in': 'Electric power',
  'entities.heat_out': 'Heat output',
  'entities.cop': 'COP',
  'entities.heat_today': 'Heat today',
  'entities.electric_today': 'Electricity today',
  'entities.valve': 'Three-way valve',
  valve_store_state: 'Valve state that means "to the store" (default: on)',
  'heating.enabled': 'Show a heating circuit',
  'heating.name': 'Heating circuit name',
  'heating.room_temperature': 'Room temperature',
  'heating.room_target': 'Room target (thermostat or sensor)',
  'heating.switch': 'Heating on/off entity',
  'store.enabled': 'Show a hot water store',
  'store.type': 'Store type',
  'store.name': 'Store name',
  'store.temperature': 'Store temperature (tank: top)',
  'store.temperature_bottom': 'Tank temperature, bottom',
  'store.target': 'Tank target (water heater, thermostat or sensor)',
  'store.percent': 'Charge percent',
  'store.energy': 'Energy stored',
  'store.element': 'Immersion / booster element',
  'store.switch': 'Hot water on/off entity',
};

const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const obj = (v: unknown): Obj => (isObj(v) ? v : {});
const storeType = (store: Obj): StoreType => (store.type === 'phase_change' ? 'phase_change' : 'tank');

const field = (name: string): Field => ({
  name,
  selector: name.endsWith('.name') || name === 'valve_store_state' ? { text: {} } : { entity: {} },
});

const toggle = (name: string): Field => ({ name, selector: { boolean: {} } });

export function editorSchema(raw: Obj): Field[] {
  const schema = ENTITY_KEYS.map((k) => field(`entities.${k}`));
  if (!Array.isArray(raw.valve_store_state)) schema.push(field('valve_store_state'));
  schema.push(toggle('heating.enabled'));
  if ('heating' in raw) schema.push(...HEATING_KEYS.map((k) => field(`heating.${k}`)));
  schema.push(toggle('store.enabled'));
  if ('store' in raw) {
    const options = [
      { value: 'tank', label: 'Water tank' },
      { value: 'phase_change', label: 'Phase change store' },
    ];
    schema.push({ name: 'store.type', selector: { select: { mode: 'dropdown', options } } });
    schema.push(...STORE_KEYS[storeType(obj(raw.store))].map((k) => field(`store.${k}`)));
  }
  return schema;
}

/** The YAML config as ha-form's flat data. */
export function toForm(raw: Obj): Obj {
  const data: Obj = { 'heating.enabled': 'heating' in raw, 'store.enabled': 'store' in raw };
  for (const block of ['entities', 'heating', 'store'])
    for (const [key, value] of Object.entries(obj(raw[block]))) data[`${block}.${key}`] = value;
  const state = raw.valve_store_state;
  if (state !== undefined && !Array.isArray(state))
    data.valve_store_state = state === true ? 'on' : state === false ? 'off' : state;
  return data;
}

function assign(target: Obj, key: string, value: unknown) {
  if (value === undefined || value === null || value === '') delete target[key];
  else target[key] = value;
}

/** Applies the form to the previous config, leaving everything the form doesn't show as it was. */
export function fromForm(data: Obj, previous: Obj): Obj {
  const out: Obj = { ...previous };
  const before = toForm(previous);
  const shown = editorSchema(previous).map((f) => f.name);
  const apply = (block: string, target: Obj) => {
    for (const name of shown) {
      const [prefix, key] = name.split('.');
      if (prefix === block && key !== 'enabled') assign(target, key, data[name]);
    }
  };

  const entities = { ...obj(previous.entities) };
  apply('entities', entities);
  if (Object.keys(entities).length) out.entities = entities;
  else delete out.entities;

  if (shown.includes('valve_store_state') && data.valve_store_state !== before.valve_store_state)
    assign(out, 'valve_store_state', data.valve_store_state);

  if (!data['heating.enabled']) delete out.heating;
  else if (!('heating' in previous)) out.heating = {};
  else {
    const heating = { ...obj(previous.heating) };
    apply('heating', heating);
    out.heating = heating;
  }

  if (!data['store.enabled']) delete out.store;
  else if (!('store' in previous)) out.store = { type: 'tank' };
  else {
    const store = { ...obj(previous.store) };
    apply('store', store);
    const type = storeType(store);
    if (type !== storeType(obj(previous.store)))
      for (const key of [...STORE_KEYS.tank, ...STORE_KEYS.phase_change])
        if (!STORE_KEYS[type].includes(key)) delete store[key];
    out.store = store;
  }
  return out;
}

export class HeatPumpHouseCardEditor extends LitElement {
  static properties = { hass: { attribute: false }, _config: { state: true } };

  declare hass?: Hass;
  declare private _config?: Obj;
  /** Blocks switched off while this editor is open, so switching them on again restores their settings. */
  private _removed: Obj = {};
  /** The store as it was before each change of type, so changing back restores that type's settings. */
  private _types: Partial<Record<StoreType, Obj>> = {};

  setConfig(config: Obj) {
    this._config = config;
  }

  private _changed(ev: CustomEvent<{ value: Obj }>) {
    ev.stopPropagation();
    if (!this._config) return;
    const previous = this._config;
    const next = fromForm(ev.detail.value, previous);
    for (const block of ['heating', 'store']) {
      if (block in previous && !(block in next)) this._removed[block] = previous[block];
      else if (!(block in previous) && block in next && block in this._removed)
        next[block] = this._removed[block];
    }
    if (isObj(previous.store) && isObj(next.store)) {
      const from = storeType(previous.store);
      const to = storeType(next.store);
      if (from !== to) {
        this._types[from] = previous.store;
        // Only the settings the other type doesn't have: shared ones keep what they are now.
        const own = STORE_KEYS[to].filter((key) => !STORE_KEYS[from].includes(key));
        const kept = own.flatMap((key) => {
          const value = this._types[to]?.[key];
          return value === undefined ? [] : [[key, value]];
        });
        next.store = { ...next.store, ...Object.fromEntries(kept) };
      }
    }
    this._config = next;
    this.dispatchEvent(
      new CustomEvent('config-changed', { bubbles: true, composed: true, detail: { config: this._config } }),
    );
  }

  protected render() {
    if (!this.hass || !this._config) return nothing;
    return html`<ha-form
      .hass=${this.hass}
      .data=${toForm(this._config)}
      .schema=${editorSchema(this._config)}
      .computeLabel=${(f: { name: string }) => LABELS[f.name] ?? f.name}
      @value-changed=${this._changed}
    ></ha-form>`;
  }
}
