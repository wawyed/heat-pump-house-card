// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { tankColor } from '../src/draw/tank-store';
import { config, hass, TANK } from './fixtures';
import { draw } from './render';

const tank = (over = {}, h = hass()) => draw(config(over, TANK), h);
/** The colours of the little tank: upper half, lower half. */
const stops = (d: ReturnType<typeof draw>) =>
  [...d.el.querySelectorAll('[data-part="store"] [data-fill]')].map((s) => s.getAttribute('fill'));
const targetText = (d: ReturnType<typeof draw>) =>
  d.q('[data-part="store"] text[data-target]')?.textContent?.trim();

describe('water tank', () => {
  it('colour scale: blue at 20 °C to red at 60 °C', () => {
    expect(tankColor(20)).toBe('#4fc3f7');
    expect(tankColor(5)).toBe('#4fc3f7');
    expect(tankColor(60)).toBe('#ff7043');
    expect(tankColor(80)).toBe('#ff7043');
    expect(tankColor(40)).toBe('#a79a9d');
    expect(tankColor(null)).toBe('#5f6368');
  });
  it('two readings colour the upper and lower half and are both shown', () => {
    const d = tank();
    expect(stops(d)).toEqual([tankColor(55), tankColor(30)]);
    expect(d.texts()).toContain('55.0°C');
    expect(d.texts()).toContain('30.0°C');
    expect(d.texts()).toContain('Hot water');
    expect(d.q('[data-entity="sensor.top"]')).not.toBeNull();
    expect(d.q('[data-entity="sensor.bottom"]')).not.toBeNull();
  });
  it('is a flat box like the others, with the tank drawn inside it', () => {
    const d = tank();
    expect(d.q('[data-part="store"] rect.box')).not.toBeNull();
    expect(d.q('[data-part="store"] linearGradient')).toBeNull();
  });
  it('one reading is uniform', () => {
    const d = tank({ store: { type: 'tank', temperature: 'sensor.top' } });
    expect(stops(d)).toEqual([tankColor(55), tankColor(55)]);
    expect(d.texts()).not.toContain('30.0°C');
  });
  it('no reading is neutral, with no temperature text', () => {
    const d = tank({ store: { type: 'tank' } });
    expect(stops(d)).toEqual([tankColor(null), tankColor(null)]);
    expect(d.q('[data-part="store"] text[data-entity]')).toBeNull();
  });
  it('one unavailable reading uses the other for the fill and shows a dash', () => {
    const d = tank({}, hass({ 'sensor.bottom': 'unavailable' }));
    expect(stops(d)).toEqual([tankColor(55), tankColor(55)]);
    expect(d.q('[data-entity="sensor.bottom"]')?.textContent?.trim()).toBe('–');
  });
  it('no target, no third line', () => {
    expect(targetText(tank())).toBeUndefined();
  });
  it.each(['water_heater.hw', 'climate.heating'])('target of %s is its set temperature', (id) => {
    const h = hass();
    h.states[id] = { entity_id: id, state: 'eco', attributes: { temperature: 48 } };
    const d = tank({ store: { type: 'tank', target: id } }, h);
    expect(targetText(d)).toBe('48.0°C');
    expect(d.q(`[data-part="store"] text[data-target][data-entity="${id}"]`)).not.toBeNull();
  });
  it('a sensor or number target is its value', () => {
    const d = tank({ store: { type: 'tank', target: 'sensor.top' } });
    expect(targetText(d)).toBe('55.0°C');
  });
  it('a water heater without a set temperature shows a dash', () => {
    const d = tank(
      { store: { type: 'tank', target: 'water_heater.hw' } },
      hass({ 'water_heater.hw': 'off' }),
    );
    expect(targetText(d)).toBe('–');
  });
  it('a phase change store draws no target', () => {
    const d = draw(config({ store: { type: 'phase_change', target: 'sensor.top' } }));
    expect(d.q('[data-target]')).toBeNull();
  });
  it('a tank draws no charge bar and ignores percent', () => {
    const d = tank({ store: { type: 'tank', percent: 'sensor.spct' } });
    expect(d.q('[data-bar]')).toBeNull();
    expect(d.q('[data-entity="sensor.spct"]')).toBeNull();
  });
});
