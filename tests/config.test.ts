import { describe, expect, it } from 'vitest';
import { normalizeConfig } from '../src/config';

describe('config', () => {
  it('a bare card is valid', () => {
    const c = normalizeConfig({ type: 'x' });
    expect(c.entities).toEqual({});
    expect(c.heating).toBeUndefined();
    expect(c.store).toBeUndefined();
    expect(c.valveStoreStates).toEqual(['on']);
    expect(c.areas).toEqual({});
    expect(c.statusColors).toEqual({});
  });
  it('heating: {} and an empty "heating:" draw heating with the default name', () => {
    for (const h of [{}, null]) expect(normalizeConfig({ heating: h }).heating?.name).toBe('Heating');
  });
  it('store needs a known type', () => {
    for (const s of [{}, null, { type: 'buffer' }])
      expect(() => normalizeConfig({ store: s })).toThrow(/store\.type.*tank.*phase_change/);
  });
  it('store default name', () => {
    expect(normalizeConfig({ store: { type: 'tank' } }).store?.name).toBe('Hot water');
  });
  it('keeps configured names and entities', () => {
    const c = normalizeConfig({
      entities: { outside: 'sensor.out' },
      heating: { name: 'Radiators', switch: 'climate.x' },
      store: { type: 'phase_change', name: 'Battery', percent: 'sensor.p' },
    });
    expect(c.entities.outside).toBe('sensor.out');
    expect(c.heating).toEqual({ name: 'Radiators', switch: 'climate.x' });
    expect(c.store).toEqual({ type: 'phase_change', name: 'Battery', percent: 'sensor.p' });
  });
  it('valve_store_state: string, list, and YAML booleans', () => {
    expect(normalizeConfig({ valve_store_state: true }).valveStoreStates).toEqual(['on']);
    expect(normalizeConfig({ valve_store_state: false }).valveStoreStates).toEqual(['off']);
    expect(normalizeConfig({ valve_store_state: 'DHW' }).valveStoreStates).toEqual(['dhw']);
    expect(normalizeConfig({ valve_store_state: ['DHW', 'Tank'] }).valveStoreStates).toEqual(['dhw', 'tank']);
    expect(normalizeConfig({ valve_store_state: '' }).valveStoreStates).toEqual(['on']);
  });
  it('empty strings are not configured', () => {
    expect(normalizeConfig({ entities: { outside: '' } }).entities.outside).toBeUndefined();
    expect(normalizeConfig({ heating: { name: '' } }).heating?.name).toBe('Heating');
  });
  it('non-object config throws', () => {
    for (const bad of [null, undefined, 'x', []])
      expect(() => normalizeConfig(bad)).toThrow(/^heat-pump-house-card: /);
  });
});
