import { describe, expect, it } from 'vitest';
import { areaOwnsTaps, resolveAction } from '../src/actions';
import { config } from './fixtures';

const c = config({
  areas: {
    store: {
      tap_action: { action: 'navigate', navigation_path: '/dashboard/hot-water' },
      hold_action: {
        action: 'perform-action',
        perform_action: 'input_boolean.turn_on',
        target: { entity_id: 'input_boolean.fill' },
        confirmation: { text: 'Fill the store now?' },
      },
    },
    heating: { tap_action: { action: 'more-info' }, entity: 'climate.heating' },
  },
});

describe('actions', () => {
  it('a configured tap is handed to Home Assistant', () => {
    const a = resolveAction(c, 'store', 'tap');
    expect(a?.action).toBe('tap');
    expect(a?.config.tap_action).toEqual({ action: 'navigate', navigation_path: '/dashboard/hot-water' });
  });
  it('hold uses hold_action and keeps its confirmation', () => {
    const a = resolveAction(c, 'store', 'hold');
    expect(a?.action).toBe('hold');
    expect(a?.config.hold_action).toMatchObject({ confirmation: { text: 'Fill the store now?' } });
  });
  it('a gesture with nothing configured does nothing', () => {
    expect(resolveAction(c, 'store', 'double_tap')).toBeNull();
    expect(resolveAction(c, 'unit', 'tap')).toBeNull();
    expect(resolveAction(config(), 'store', 'tap')).toBeNull();
  });
  it('more-info on an area uses the area entity', () => {
    expect(resolveAction(c, 'heating', 'tap')?.config.entity).toBe('climate.heating');
  });
  it('only areas with an action own taps', () => {
    expect(areaOwnsTaps(c, 'store')).toBe(true);
    expect(areaOwnsTaps(c, 'unit')).toBe(false);
    expect(areaOwnsTaps(config({ areas: { unit: { tap_action: { action: 'none' } } } }), 'unit')).toBe(false);
  });
});
