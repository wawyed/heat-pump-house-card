// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HeatPumpHouseCard } from '../src/card';
import '../src/index';
import type { Hass } from '../src/types';
import { hass, RAW, raw } from './fixtures';

async function card(configuration: unknown = RAW, h: Hass = hass()) {
  const el = document.createElement('heat-pump-house-card') as HeatPumpHouseCard;
  el.setConfig(configuration);
  el.hass = h;
  document.body.append(el);
  await el.updateComplete;
  const events: { type: string; detail: Record<string, unknown> }[] = [];
  for (const type of ['hass-action', 'hass-more-info'])
    el.addEventListener(type, (e) => events.push({ type, detail: (e as CustomEvent).detail }));
  const q = (s: string) => el.shadowRoot!.querySelector(s)!;
  const send = (s: string, type: string) =>
    q(s).dispatchEvent(new Event(type, { bubbles: true, composed: true }));
  return { el, q, send, events };
}

const areas = {
  store: {
    tap_action: { action: 'navigate', navigation_path: '/x' },
    hold_action: { action: 'more-info' },
  },
};

afterEach(() => {
  document.body.replaceChildren();
  vi.useRealTimers();
});

describe('card element', () => {
  it('is registered and listed in the card picker', () => {
    expect(customElements.get('heat-pump-house-card')).toBe(HeatPumpHouseCard);
    const cards = (window as unknown as { customCards: { type: string; name: string }[] }).customCards;
    expect(cards).toContainEqual(
      expect.objectContaining({ type: 'heat-pump-house-card', name: 'Heat pump card' }),
    );
  });
  it('the card picker stub renders with no entities at all', async () => {
    const stub = { type: 'custom:heat-pump-house-card', ...HeatPumpHouseCard.getStubConfig() };
    const { q } = await card(stub, { states: {} });
    expect(q('svg')).not.toBeNull();
    expect(q('[data-part="store"]')).not.toBeNull();
  });
  it('a bare config renders', async () => {
    const { q } = await card({ type: 'custom:heat-pump-house-card' }, { states: {} });
    expect(q('.fan')).not.toBeNull();
  });
  it('a bad config throws', () => {
    expect(() => new HeatPumpHouseCard().setConfig({ store: {} })).toThrow(/store\.type/);
  });
  it('takes the full width of its section', () => {
    const el = new HeatPumpHouseCard();
    expect(el.getGridOptions()).toEqual({ columns: 'full', min_columns: 6, rows: 'auto' });
    expect(el.getCardSize()).toBe(5);
  });
  it('a tap on a value opens its more-info', async () => {
    const { send, events } = await card();
    send('[data-entity="sensor.flow"]', 'click');
    expect(events).toEqual([{ type: 'hass-more-info', detail: { entityId: 'sensor.flow' } }]);
  });
  it('a tap on a configured area is handed to Home Assistant', async () => {
    const { send, events } = await card(raw({ areas }));
    send('[data-area="store"]', 'click');
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({ type: 'hass-action', detail: { action: 'tap' } });
  });
  it('a hold fires the hold action and no tap after it', async () => {
    const { send, events } = await card(raw({ areas }));
    vi.useFakeTimers();
    send('[data-area="store"]', 'pointerdown');
    vi.advanceTimersByTime(500);
    send('[data-area="store"]', 'pointerup');
    send('[data-area="store"]', 'click');
    expect(events.map((e) => e.detail.action)).toEqual(['hold']);
  });
  it('a double tap fires only the double tap action', async () => {
    const both = { store: { ...areas.store, double_tap_action: { action: 'more-info' } } };
    const { send, events } = await card(raw({ areas: both }));
    vi.useFakeTimers();
    send('[data-area="store"]', 'click');
    send('[data-area="store"]', 'click');
    vi.advanceTimersByTime(400);
    expect(events.map((e) => e.detail.action)).toEqual(['double_tap']);
  });
  it('a tap on nothing configured does nothing', async () => {
    const { send, events } = await card();
    send('svg', 'click');
    expect(events).toEqual([]);
  });
  it('re-renders on a state change and on a config change', async () => {
    const { el, q } = await card();
    el.hass = hass({ 'sensor.flow': 40 });
    await el.updateComplete;
    expect(q('[data-entity="sensor.flow"]').textContent?.trim()).toBe('40.0°C');
    el.setConfig(raw({ heating: { name: 'Underfloor' } }));
    await el.updateComplete;
    expect(el.shadowRoot!.textContent).toContain('Underfloor');
  });
  it('marks itself light only when Home Assistant says the theme is light', async () => {
    const { el } = await card();
    expect(el.hasAttribute('light')).toBe(false);
    el.hass = { ...hass(), themes: { darkMode: false } };
    expect(el.hasAttribute('light')).toBe(true);
    el.hass = { ...hass(), themes: { darkMode: true } };
    expect(el.hasAttribute('light')).toBe(false);
  });
});
