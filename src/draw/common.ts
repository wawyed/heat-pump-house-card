import { html, nothing, svg } from 'lit';
import { areaOwnsTaps } from '../actions';
import { pillWidth } from '../format';
import type { Config } from '../types';
import { CARD_BG, COLD, GREEN, ICON, IDLE, MUTED } from './constants';

/** The data-entity attribute: the entity id, or no attribute when nothing is configured. */
export const ent = (id: string | undefined) => id ?? nothing;

export const move = (on: boolean) => (on ? 'move' : '');

export const pipe = (d: string, colour: string, moving: boolean) =>
  svg`<path class="pipe ${move(moving)}" stroke=${colour} d=${d}/>`;

/**
 * A box title centred on the store / heating column. HTML, so a name that is too wide gets an ellipsis
 * whatever the font. Narrower when a power icon takes the top right corner.
 */
export function boxName(name: string, baseline: number, hasIcon: boolean) {
  const width = hasIcon ? 74 : 96;
  return svg`<foreignObject x=${342 - width / 2} y=${baseline - 14} width=${width} height="19">${html`<div class="name" title=${name}>${name}</div>`}</foreignObject>`;
}

export const returnColour = (lit: boolean) => (lit ? COLD : IDLE);

export interface Pill {
  cx: number;
  cy: number;
  width?: number;
  colour: string;
  text: string;
  textColour: string;
  icon: keyof typeof ICON;
  entity: string;
}

export function pill({ cx, cy, colour, text, textColour, icon, entity, width = pillWidth(text) }: Pill) {
  const x = cx - width / 2;
  return svg`<rect x=${x} y=${cy - 15} width=${width} height="30" rx="7" style="fill:${CARD_BG}" stroke=${colour} stroke-width="1.8"/>
    <path d=${ICON[icon]} transform="translate(${x + 6} ${cy - 9}) scale(.75)" style="fill:${colour}"/>
    <text x=${cx + 9} y=${cy + 7} text-anchor="middle" font-size="20" font-weight="600" style="fill:${textColour}" data-entity=${entity}>${text}</text>`;
}

/** A daily total with its caption. */
export const dayTotal = (
  x: number,
  y: number,
  value: string,
  label: string,
  colour: string,
  entity: string,
) =>
  svg`<text x=${x} y=${y} text-anchor="middle" font-size="17" style="fill:${colour}" data-entity=${entity}>${value}</text>
    <text x=${x} y=${y + 13} text-anchor="middle" font-size="9.5" class="sub" style="letter-spacing:.06em">${label}</text>`;

/** Muted when the unit is not running. */
export const dayColour = (running: boolean, colour: string) => (running ? colour : MUTED);

/** Small power icon. Tap = its own action if configured, else more-info. */
export function powerIcon(
  config: Config,
  key: 'heating_switch' | 'store_switch',
  entity: string | undefined,
  cy: number,
  on: boolean | null,
) {
  if (!entity) return nothing;
  const cx = 389;
  const colour = on === true ? GREEN : on === false ? IDLE : 'rgba(127,127,127,.35)';
  const owns = areaOwnsTaps(config, key);
  return svg`<g data-icon=${key} data-area=${owns ? key : nothing} data-entity=${owns ? nothing : entity}
    role=${owns ? 'button' : nothing} tabindex=${owns ? '0' : nothing} aria-label=${owns ? key : nothing}>
    <circle cx=${cx} cy=${cy} r="10" style="fill:${CARD_BG}" stroke="var(--divider-color,#3a4048)"/>
    <path d="M${cx - 4.2} ${cy - 3.6} A6 6 0 1 0 ${cx + 4.2} ${cy - 3.6}" fill="none" stroke=${colour} stroke-width="2.2" stroke-linecap="round"/>
    <line x1=${cx} y1=${cy - 7} x2=${cx} y2=${cy - 1} stroke=${colour} stroke-width="2.2" stroke-linecap="round"/></g>`;
}
