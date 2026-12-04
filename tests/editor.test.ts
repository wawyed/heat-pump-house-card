// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { HeatPumpHouseCard } from '../src/card';
import { editorSchema, fromForm, toForm } from '../src/editor';
import '../src/index';
import { normalizeConfig } from '../src/config';
import { hass, RAW, raw, TANK } from './fixtures';

const names = (config: Record<string, unknown>) => editorSchema(config).map((f) => f.name);
const edit = (config: Record<string, unknown>, change: Record<string, unknown>) =>
  fromForm({ ...toForm(config), ...change }, config);

describe('editor', () => {
  it('offers every entity, and block fields only when the block is on', () => {
    const bare = names({});
    expect(bare).toContain('entities.outside');
    expect(bare).toContain('entities.valve');
    expect(bare).toContain('heating.enabled');
    expect(bare).toContain('store.enabled');
    expect(bare).not.toContain('heating.name');
    expect(bare).not.toContain('store.type');
    expect(names(RAW)).toContain('heating.room_target');
  });
  it('store fields follow the type', () => {
    expect(names(TANK)).toContain('store.temperature_bottom');
    expect(names(TANK)).not.toContain('store.percent');
    expect(names(TANK)).not.toContain('store.energy');
    expect(names(TANK)).toContain('store.target');
    expect(names(RAW)).not.toContain('store.target');
    expect(names(RAW)).toContain('store.percent');
    expect(names(RAW)).not.toContain('store.temperature_bottom');
  });
  it('an untouched form gives back the same config', () => {
    expect(edit(RAW, {})).toEqual(RAW);
    expect(edit(TANK, {})).toEqual(TANK);
    expect(edit({ type: 'x' }, {})).toEqual({ type: 'x' });
  });
  it('switching a block off removes it; on adds a usable block', () => {
    const off = edit(RAW, { 'heating.enabled': false, 'store.enabled': false });
    expect(off).not.toHaveProperty('heating');
    expect(off).not.toHaveProperty('store');
    const on = edit({ type: 'x' }, { 'heating.enabled': true, 'store.enabled': true });
    expect(on).toEqual({ type: 'x', heating: {}, store: { type: 'tank' } });
    expect(() => normalizeConfig(on)).not.toThrow();
  });
  it('areas, status_colors, type and unknown keys survive an edit', () => {
    const config = raw({
      areas: { unit: { tap_action: { action: 'more-info' } } },
      status_colors: { Heating: 'pink' },
      grid_options: { columns: 'full' },
    });
    const out = edit(config, { 'entities.outside': 'sensor.other' });
    expect(out).toMatchObject({
      type: config.type,
      areas: config.areas,
      status_colors: config.status_colors,
      grid_options: config.grid_options,
      entities: { outside: 'sensor.other' },
    });
  });
  it('a cleared field removes its key', () => {
    for (const empty of ['', undefined]) {
      const out = edit(RAW, { 'entities.outside': empty, 'heating.name': empty, 'store.element': empty });
      expect(out.entities).not.toHaveProperty('outside');
      expect(out.heating).not.toHaveProperty('name');
      expect(out.store).not.toHaveProperty('element');
    }
    expect(edit({ entities: { outside: 'sensor.o' } }, { 'entities.outside': '' })).toEqual({});
  });
  it('a list valve_store_state is left alone and not offered', () => {
    const config = raw({ valve_store_state: ['dhw', 'tank'] });
    expect(names(config)).not.toContain('valve_store_state');
    expect(edit(config, {}).valve_store_state).toEqual(['dhw', 'tank']);
    expect(names(RAW)).toContain('valve_store_state');
    expect(edit(RAW, { valve_store_state: 'DHW' }).valve_store_state).toBe('DHW');
    expect(toForm({ valve_store_state: true }).valve_store_state).toBe('on');
  });
  it('changing the store type drops the other type’s keys', () => {
    const toTank = edit(RAW, { 'store.type': 'tank' }).store as Record<string, unknown>;
    expect(toTank).not.toHaveProperty('percent');
    expect(toTank).not.toHaveProperty('energy');
    expect(toTank.temperature).toBe('sensor.stemp');
    const withTarget = { ...TANK, store: { ...TANK.store, target: 'water_heater.hw' } };
    const toPhase = edit(withTarget, { 'store.type': 'phase_change' }).store;
    expect(toPhase).not.toHaveProperty('target');
    expect(toPhase).not.toHaveProperty('temperature_bottom');
  });
  it('a block switched off and on again gets its settings back', async () => {
    const editor = document.createElement('heat-pump-house-card-editor') as HTMLElement & {
      setConfig(c: unknown): void;
      hass: unknown;
      updateComplete: Promise<unknown>;
    };
    let config: Record<string, unknown> = RAW;
    editor.setConfig(config);
    editor.hass = hass();
    document.body.append(editor);
    editor.addEventListener('config-changed', (e) => {
      config = (e as CustomEvent).detail.config;
      editor.setConfig(config); // Home Assistant hands the new config straight back
    });
    const toggle = async (name: string, on: boolean) => {
      await editor.updateComplete;
      const form = editor.shadowRoot!.querySelector('ha-form') as HTMLElement & { data: object };
      form.dispatchEvent(
        new CustomEvent('value-changed', { detail: { value: { ...form.data, [name]: on } } }),
      );
    };
    for (const block of ['heating', 'store'] as const) {
      await toggle(`${block}.enabled`, false);
      expect(config).not.toHaveProperty(block);
      await toggle(`${block}.enabled`, true);
      expect(config[block]).toEqual(RAW[block]);
    }
    editor.remove();
  });
  it('changing the store type and back restores that type’s settings', async () => {
    const editor = document.createElement('heat-pump-house-card-editor') as HTMLElement & {
      setConfig(c: unknown): void;
      hass: unknown;
      updateComplete: Promise<unknown>;
    };
    let config: Record<string, unknown> = RAW;
    editor.setConfig(config);
    editor.hass = hass();
    document.body.append(editor);
    editor.addEventListener('config-changed', (e) => {
      config = (e as CustomEvent).detail.config;
      editor.setConfig(config);
    });
    const change = async (values: Record<string, unknown>) => {
      await editor.updateComplete;
      const form = editor.shadowRoot!.querySelector('ha-form') as HTMLElement & { data: object };
      form.dispatchEvent(
        new CustomEvent('value-changed', { detail: { value: { ...form.data, ...values } } }),
      );
    };
    await change({ 'store.type': 'tank' });
    expect(config.store).not.toHaveProperty('percent');
    await change({ 'store.type': 'phase_change' });
    expect(config.store).toEqual(RAW.store);

    // the tank's own settings come back too, and shared ones keep their latest value
    await change({ 'store.type': 'tank' });
    await change({ 'store.temperature_bottom': 'sensor.bottom', 'store.name': 'Cylinder' });
    await change({ 'store.element': '' });
    await change({ 'store.type': 'phase_change' });
    expect(config.store).toMatchObject({ name: 'Cylinder', percent: 'sensor.spct', energy: 'sensor.skwh' });
    expect(config.store).not.toHaveProperty('temperature_bottom');
    expect(config.store).not.toHaveProperty('element');
    await change({ 'store.type': 'tank' });
    expect(config.store).toMatchObject({ temperature_bottom: 'sensor.bottom', name: 'Cylinder' });
    expect(config.store).not.toHaveProperty('percent');
    editor.remove();
  });
  it('the card hands out the editor, which reports changes', async () => {
    const editor = HeatPumpHouseCard.getConfigElement() as HTMLElement & {
      setConfig(c: unknown): void;
      hass: unknown;
      updateComplete: Promise<unknown>;
    };
    editor.setConfig(RAW);
    editor.hass = hass();
    document.body.append(editor);
    await editor.updateComplete;
    const form = editor.shadowRoot!.querySelector('ha-form') as HTMLElement & {
      data: Record<string, unknown>;
      computeLabel(f: { name: string }): string;
    };
    expect(form.computeLabel({ name: 'entities.flow_temp' })).toBe('Flow temperature');
    let changed: unknown;
    editor.addEventListener('config-changed', (e) => (changed = (e as CustomEvent).detail.config));
    form.dispatchEvent(
      new CustomEvent('value-changed', { detail: { value: { ...form.data, 'store.name': 'Cylinder' } } }),
    );
    expect(changed).toMatchObject({ store: { name: 'Cylinder' } });
    editor.remove();
  });
});
