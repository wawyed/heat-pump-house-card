import type { AreaConfig, AreaName, Config } from './types';

/* areas.<area> takes Home Assistant's tap_action / hold_action / double_tap_action (plus an optional entity
 * for more-info). A tap on a value always opens that value's more-info; an area's actions apply to the rest. */
export const GESTURES = ['tap', 'hold', 'double_tap'] as const;

export type Gesture = (typeof GESTURES)[number];

const actionOf = (area: AreaConfig | undefined, gesture: Gesture) => {
  const action = area?.[`${gesture}_action`] as { action?: string } | undefined;
  return action && action.action !== 'none' ? action : null;
};

export const areaOwnsTaps = (config: Config, area: AreaName) =>
  GESTURES.some((g) => actionOf(config.areas[area], g) !== null);

/** What to hand to Home Assistant as a hass-action event, or null for nothing. */
export function resolveAction(
  config: Config,
  area: AreaName,
  gesture: Gesture,
): { config: AreaConfig; action: Gesture } | null {
  const a = config.areas[area];
  return actionOf(a, gesture) ? { config: { ...a }, action: gesture } : null;
}
