// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { cardStyles } from '../src/draw/card';
import { allUnavailable, config, ENTITIES, entities, hass } from './fixtures';
import { draw } from './render';

const bare = () => config({ entities: undefined, heating: undefined, store: undefined });
const tap = { tap_action: { action: 'navigate', navigation_path: '/x' } };

describe('drawing', () => {
  it('canvas', () => {
    expect(draw().q('svg')?.getAttribute('viewBox')).toBe('0 0 400 300');
  });
  it('values carry their entity id', () => {
    const { q } = draw(config(), hass({}, { attributes: { 'climate.heating': { temperature: 21 } } }));
    const ids = [
      ...Object.entries(ENTITIES)
        .filter(([k]) => !['mode', 'defrost'].includes(k))
        .map(([, v]) => v),
      'sensor.room',
      'climate.heating',
      'sensor.spct',
      'sensor.skwh',
      'sensor.stemp',
    ];
    for (const id of ids) expect(q(`[data-entity="${id}"]`), id).not.toBeNull();
  });
  it('shows the configured parts', () => {
    const { q } = draw();
    for (const part of [
      'outside',
      'heating',
      'store',
      'valve',
      'cop',
      'heat-today',
      'electric-today',
      'power-in',
      'heat-out',
    ])
      expect(q(`[data-part="${part}"]`), part).not.toBeNull();
  });
  it('no store: no store or valve', () => {
    const { q, texts } = draw(config({ store: undefined }));
    expect(q('[data-part="store"]')).toBeNull();
    expect(q('[data-part="valve"]')).toBeNull();
    expect(q('[data-part="heating"]')).not.toBeNull();
    expect(texts()).not.toContain('Hot water');
  });
  it('no heating: no heating part', () => {
    const { q, texts } = draw(config({ heating: undefined }));
    expect(q('[data-part="heating"]')).toBeNull();
    expect(q('[data-part="store"]')).not.toBeNull();
    expect(texts()).not.toContain('Heating');
  });
  it('bare config draws only the unit', () => {
    const { el } = draw(bare(), { states: {} });
    expect(el.querySelectorAll('[data-part]').length).toBe(0);
    expect(el.querySelectorAll('.pipe').length).toBe(0);
    expect(el.querySelectorAll('[data-entity]').length).toBe(0);
    expect(el.querySelector('.fan')).not.toBeNull();
  });
  it('values that are not configured are not drawn', () => {
    const c = config({
      ...entities({
        outside: undefined,
        return_temp: undefined,
        flow_target: undefined,
        cop: undefined,
        electric_today: undefined,
      }),
      heating: {},
      store: { type: 'phase_change', percent: 'sensor.spct' },
    });
    const { q, texts } = draw(c);
    expect(q('[data-part="outside"]')).toBeNull();
    expect(q('[data-part="cop"]')).toBeNull();
    expect(q('[data-part="electric-today"]')).toBeNull();
    expect(texts().some((t) => t?.startsWith('ΔT') || t?.startsWith('target'))).toBe(false);
    expect(texts()).toContain('63%');
  });
  it('COP box with only daily totals shows today, with only cop no today line', () => {
    expect(draw(config(entities({ cop: undefined }))).texts()).toContain('today 3.4');
    const only = draw(config(entities({ heat_today: undefined }))).texts();
    expect(only).toContain('4.2');
    expect(only.some((t) => t?.startsWith('today'))).toBe(false);
  });
  it('configured but unavailable shows a dash', () => {
    const { texts, q } = draw(config(), allUnavailable());
    expect(texts().filter((t) => t === '–').length).toBeGreaterThan(5);
    expect(q('[data-part="store"]')).not.toBeNull();
  });
  it('configured names and state text are escaped', () => {
    const c = config({ heating: { name: '<b>x</b>' } });
    const { el, texts } = draw(c, hass({ 'sensor.status': '<script>y</script>' }));
    expect(texts()).toContain('<b>x</b>');
    expect(el.querySelector('b, script')).toBeNull();
  });
  it('names are cut by their width, and keep clear of the power icon', () => {
    const width = (c: ReturnType<typeof config>, part: string) =>
      draw(c).q(`[data-part="${part}"] foreignObject`)?.getAttribute('width');
    const long = 'HOT WATER TANKS';
    const named = config({ heating: { name: long }, store: { type: 'tank', name: long } });
    expect(width(named, 'heating')).toBe('96');
    expect(width(named, 'store')).toBe('96');
    // with a switch the icon takes the top right corner
    expect(width(config(), 'heating')).toBe('74');
    expect(width(config(), 'store')).toBe('74');
    // the whole name stays in the page; CSS adds the ellipsis, and the full name shows on hover
    const name = draw(named).q('[data-part="heating"] .name');
    expect(name?.textContent).toBe(long);
    expect(name?.getAttribute('title')).toBe(long);
    expect(cardStyles.cssText).toMatch(/.name {[^}]*text-overflow: ellipsis/);
  });
  it('no tap area for a part that is not drawn', () => {
    const c = config({
      store: undefined,
      heating: undefined,
      ...entities({ cop: undefined, heat_today: undefined }),
      areas: { store: tap, heating: tap, stats: tap, pipes: tap, unit: tap },
    });
    const { el } = draw(c);
    expect([...el.querySelectorAll('[data-area]')].map((a) => a.getAttribute('data-area'))).toEqual(['unit']);
  });
  it('COP box is green when ok, grey in defrost, and heat goes negative', () => {
    const box = 'rect[x="128"][y="214"]';
    expect(draw().q(box)?.getAttribute('stroke')).toBe('#81c784');
    const d = draw(config(), hass({ 'binary_sensor.defrost': 'on', 'sensor.hout': -3420 }));
    expect(d.q(box)?.getAttribute('stroke')).toBe('#5f6368');
    expect(d.texts()).toContain('−3.42 kW');
  });
  it('stats area sits on the COP box', () => {
    const a = draw(config({ areas: { stats: tap } })).q('[data-area="stats"]');
    expect(['x', 'y', 'width', 'height'].map((k) => a?.getAttribute(k))).toEqual(['128', '214', '88', '74']);
  });
  it('phase change without percent has no charge bar', () => {
    const { q } = draw(config({ store: { type: 'phase_change', energy: 'sensor.skwh' } }));
    expect(q('[data-bar]')).toBeNull();
    expect(draw().q('[data-bar]')).not.toBeNull();
  });
  it('power icons only where a switch is configured', () => {
    expect(draw().el.querySelectorAll('[data-icon]').length).toBe(2);
    expect(
      draw(config({ heating: {}, store: { type: 'tank' } })).el.querySelectorAll('[data-icon]').length,
    ).toBe(0);
  });
  it('valve entity is tappable, and the valve is drawn without it when both circuits exist', () => {
    expect(draw().q('[data-part="valve"] [data-entity="binary_sensor.valve"]')).not.toBeNull();
    expect(draw(config(entities({ valve: undefined }))).q('[data-part="valve"]')).not.toBeNull();
    expect(
      draw(config({ ...entities({ valve: undefined }), heating: undefined })).q('[data-part="valve"]'),
    ).toBeNull();
  });
  it('flow animation speed follows the flow rate', () => {
    expect(draw().q('svg')?.getAttribute('style')).toContain('--flow-duration:1.40s');
  });
});
