// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { tankColor } from '../src/draw/tank-store';
import { config, hass, TANK } from './fixtures';
import { draw } from './render';

const tank = (over = {}, h = hass()) => draw(config(over, TANK), h);
const stops = (d: ReturnType<typeof draw>) =>
  [...d.el.querySelectorAll('[data-part="store"] stop')].map((s) => s.getAttribute('stop-color'));

describe('water tank', () => {
  it('colour scale: blue at 20 °C to red at 60 °C', () => {
    expect(tankColor(20)).toBe('#4fc3f7');
    expect(tankColor(5)).toBe('#4fc3f7');
    expect(tankColor(60)).toBe('#ff7043');
    expect(tankColor(80)).toBe('#ff7043');
    expect(tankColor(40)).toBe('#a79a9d');
    expect(tankColor(null)).toBe('#5f6368');
  });
  it('two readings blend top to bottom and are both shown', () => {
    const d = tank();
    expect(stops(d)).toEqual([tankColor(55), tankColor(30)]);
    expect(d.texts()).toContain('55.0°C');
    expect(d.texts()).toContain('30.0°C');
    expect(d.texts()).toContain('Hot water');
    expect(d.q('[data-entity="sensor.top"]')).not.toBeNull();
    expect(d.q('[data-entity="sensor.bottom"]')).not.toBeNull();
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
  it('a tank draws no charge bar and ignores percent', () => {
    const d = tank({ store: { type: 'tank', percent: 'sensor.spct' } });
    expect(d.q('[data-bar]')).toBeNull();
    expect(d.q('[data-entity="sensor.spct"]')).toBeNull();
  });
});
