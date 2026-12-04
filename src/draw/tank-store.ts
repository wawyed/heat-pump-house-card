import { nothing, svg } from 'lit';
import type { Config, Model, StoreConfig } from '../types';
import { boxName } from './common';
import { COLD, HOT, ICON, IDLE, MUTED } from './constants';

const COLD_C = 20;
const HOT_C = 60;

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

/** A water tank: the same box as the others, with a small tank (top and bottom colour) beside the readings. */
export function drawTankStore(m: Model, store: StoreConfig, _c: Config, stroke: string | null) {
  const known = m.tankTempsC.filter((t): t is number => t !== null);
  const top = m.tankTempsC[0] ?? known[0] ?? null;
  const bottom = m.tankTempsC[m.tankTempsC.length - 1] ?? known[0] ?? null;
  const reading = (y: number, weight: number, entity: string | undefined, text: string) =>
    entity
      ? svg`<text x="326" y=${y} font-size="16" font-weight=${weight} data-entity=${entity}>${text}</text>`
      : nothing;
  return svg`<rect x="290" y="178" width="104" height="106" rx="8" class="box" style=${stroke ? `stroke:${stroke}` : ''}/>
    ${boxName(store.name, 198, !!store.switch)}
    <clipPath id="tank"><rect x="298" y="212" width="20" height="62" rx="7"/></clipPath>
    <g clip-path="url(#tank)">
      <rect data-fill x="298" y="212" width="20" height="31" fill=${tankColor(top)}/>
      <rect data-fill x="298" y="243" width="20" height="31" fill=${tankColor(bottom)}/>
    </g>
    <rect x="298" y="212" width="20" height="62" rx="7" fill="none" stroke=${IDLE} stroke-width="2"/>
    ${reading(226, 700, store.temperature, m.text.storeTemp)}
    ${reading(248, 500, store.temperature_bottom, m.text.storeTempBottom)}
    ${
      store.target
        ? svg`<path d=${ICON.thermostat} transform="translate(324 258) scale(.6)" style="fill:${MUTED}"/>
          <text data-target x="342" y="270" font-size="14" font-weight="500" class="sub" data-entity=${store.target}>${m.text.storeTarget}</text>`
        : nothing
    }`;
}
