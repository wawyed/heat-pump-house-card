import { nothing, svg } from 'lit';
import type { Config, Model, StoreConfig } from '../types';
import { boxName } from './common';
import { COLD, HOT, IDLE } from './constants';

const COLD_C = 20;
const HOT_C = 60;
const SHAPE = 'M290 190 Q290 178 342 178 Q394 178 394 190 V272 Q394 284 342 284 Q290 284 290 272 Z';

const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/** Blue at 20 °C blending to red at 60 °C; grey without a reading. */
export function tankColor(tempC: number | null): string {
  if (tempC === null) return IDLE;
  const t = Math.min(1, Math.max(0, (tempC - COLD_C) / (HOT_C - COLD_C)));
  const hot = channels(HOT);
  return `#${channels(COLD)
    .map((c, i) => Math.round(c + (hot[i] - c) * t))
    .map((c) => c.toString(16).padStart(2, '0'))
    .join('')}`;
}

/** A water tank: a cylinder shaded from its top reading to its bottom reading. */
export function drawTankStore(m: Model, store: StoreConfig, _c: Config, stroke: string | null) {
  const known = m.tankTempsC.filter((t): t is number => t !== null);
  const top = m.tankTempsC[0] ?? known[0] ?? null;
  const bottom = m.tankTempsC[m.tankTempsC.length - 1] ?? known[0] ?? null;
  const reading = (y: number, entity: string | undefined, text: string) =>
    entity
      ? svg`<text x="342" y=${y} text-anchor="middle" font-size="16" font-weight="600" data-entity=${entity}>${text}</text>`
      : nothing;
  return svg`<defs><linearGradient id="tank" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0.15" stop-color=${tankColor(top)}/>
      <stop offset="0.85" stop-color=${tankColor(bottom)}/>
    </linearGradient></defs>
    <path d=${SHAPE} fill="url(#tank)" fill-opacity=".4" stroke=${stroke ?? 'var(--divider-color,#3a4048)'} stroke-width="1.5"/>
    ${boxName(store.name, 198, !!store.switch)}
    ${reading(228, store.temperature, m.text.storeTemp)}
    ${reading(268, store.temperature_bottom, m.text.storeTempBottom)}`;
}
