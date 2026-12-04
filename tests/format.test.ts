import { describe, expect, it } from 'vitest';
import { convertTemp, DASH, fmt, kwh, num, pillWidth, power, toLpm, watts } from '../src/format';

const s = (state: string, unit?: string) => ({
  'sensor.a': { entity_id: 'sensor.a', state, attributes: unit ? { unit_of_measurement: unit } : {} },
});

describe('format', () => {
  it('power', () => {
    expect(power(476)).toBe('476 W');
    expect(power(999.6)).toBe('1.00 kW');
    expect(power(-3420)).toBe('−3.42 kW');
    expect(power(null)).toBe('–');
  });
  it('pill width', () => {
    expect(pillWidth('–')).toBe(96);
    expect(pillWidth('2.23 kW')).toBe(107);
    expect(pillWidth('−3.42 kW')).toBe(117);
  });
  it('unavailable states are null', () => {
    for (const state of ['unavailable', 'unknown', 'none', '', 'abc'])
      expect(num(s(state), 'sensor.a')).toBeNull();
    expect(num({}, 'sensor.a')).toBeNull();
    expect(num(s('1'), undefined)).toBeNull();
  });
  it('fmt', () => {
    expect(fmt(1.25, 1, '°C')).toBe('1.3°C');
    expect(fmt(null, 1, '°C')).toBe(DASH);
  });
  it('power and energy units', () => {
    expect(watts(s('0.476', 'kW'), 'sensor.a')).toBe(476);
    expect(watts(s('0.0012', 'MW'), 'sensor.a')).toBeCloseTo(1200);
    expect(watts(s('12'), 'sensor.a')).toBe(12);
    expect(kwh(s('11000', 'Wh'), 'sensor.a')).toBe(11);
    expect(kwh(s('0.011', 'MWh'), 'sensor.a')).toBeCloseTo(11);
    expect(kwh(s('3.2', 'kWh'), 'sensor.a')).toBe(3.2);
  });
  it('flow and temperature units', () => {
    expect(toLpm(0.6, 'm³/h')).toBeCloseTo(10);
    expect(toLpm(2, 'gal/min')).toBeCloseTo(7.5708);
    expect(toLpm(8, 'weird')).toBe(8);
    expect(convertTemp(68, '°F', '°C')).toBeCloseTo(20);
    expect(convertTemp(20, '°C', '°F')).toBeCloseTo(68);
    expect(convertTemp(20, '°C', '°C')).toBe(20);
  });
});
