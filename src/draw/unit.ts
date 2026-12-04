import { nothing, svg } from 'lit';
import type { Config, Model } from '../types';
import { dayColour, dayTotal, ent, move, pill } from './common';
import {
  AIR,
  AIR_IDLE,
  COP_TODAY,
  ELEC_TODAY,
  COLD,
  ELEC,
  GREEN,
  HOT,
  IDLE,
  MUTED,
  PRIMARY,
} from './constants';

/** The outdoor unit with the air above it and the electricity below it. */
export function drawUnit(m: Model, c: Config) {
  const e = c.entities;
  const run = m.running;
  const stroke = m.defrost ? COLD : run ? HOT : IDLE;
  const fill = m.defrost ? 'rgba(79,195,247,.12)' : run ? 'rgba(255,112,67,.12)' : 'transparent';
  const airColour = run ? AIR : IDLE;
  const elecColour = run ? ELEC : IDLE;

  const outside = e.outside
    ? svg`<g data-part="outside">
        <path class=${move(run)} d="M54 37 V54" stroke=${airColour} stroke-width="3" stroke-linecap="round" fill="none"/>
        ${pill({ cx: 54, cy: 22, width: 96, colour: airColour, text: m.text.outside, textColour: run ? AIR : AIR_IDLE, icon: 'wind', entity: e.outside })}
      </g>`
    : nothing;

  const hz =
    m.hzParts && e.target_hz
      ? svg`${m.hzParts.now} → <tspan data-entity=${e.target_hz}>${m.hzParts.target}</tspan>`
      : m.text.hz;

  return svg`${outside}
    <rect x="8" y="54" width="92" height="142" rx="10" fill=${fill} stroke=${stroke} stroke-width="2"/>
    ${
      m.status
        ? svg`<text x="54" y="76" text-anchor="middle" font-size="12" font-weight="600" letter-spacing=".04em" data-entity=${ent(e.status ?? e.defrost)} style=${m.statusColor ? `fill:${m.statusColor}` : ''}>${m.status.toUpperCase()}</text>`
        : nothing
    }
    <circle cx="54" cy="122" r="26" fill="none" stroke=${IDLE} stroke-width="2"/>
    <g class="fan ${run ? 'spin' : ''}" stroke=${run ? PRIMARY : IDLE} stroke-width="4" stroke-linecap="round">
      <line x1="54" y1="100" x2="54" y2="144"/><line x1="32" y1="122" x2="76" y2="122"/></g>
    ${
      e.compressor_hz
        ? svg`<text x="54" y="180" text-anchor="middle" font-size="17" font-weight="600" data-entity=${e.compressor_hz}>${hz}</text>`
        : nothing
    }
    ${
      e.power_in
        ? svg`<g data-part="power-in">
            <path d="M54 196 V226" stroke=${elecColour} stroke-width="3" stroke-linecap="round"/>
            <circle cx="54" cy="202" r="2.8" fill=${elecColour}/>
            ${pill({ cx: 54, cy: 241, width: 104, colour: elecColour, text: m.text.powerIn, textColour: run ? ELEC : MUTED, icon: 'flash', entity: e.power_in })}
          </g>`
        : nothing
    }
    ${
      e.electric_today
        ? svg`<g data-part="electric-today">${dayTotal(54, 280, m.text.elecToday, 'ELECTRICITY TODAY', dayColour(run, ELEC_TODAY), e.electric_today)}</g>`
        : nothing
    }
    ${drawCop(m, c)}`;
}

/** The COP box: the live figure, today's figure, or both. */
function drawCop(m: Model, c: Config) {
  const e = c.entities;
  const today = !!e.heat_today && !!e.electric_today;
  if (!hasCopBox(c)) return nothing;
  const colour = m.copOk ? GREEN : IDLE;
  const fill = m.copOk ? 'rgba(129,199,132,.08)' : 'var(--secondary-background-color, rgba(127,127,127,.08))';
  return svg`<g data-part="cop">
    <rect x="128" y="214" width="88" height="74" rx="9" style="fill:${fill}" stroke=${colour} stroke-width="1.8"/>
    <text x="172" y="228" text-anchor="middle" font-size="10" class="sub" style="letter-spacing:.08em">COP</text>
    ${
      e.cop
        ? svg`<text x="172" y="258" text-anchor="middle" font-size="30" font-weight="700" style="fill:${m.copOk ? GREEN : MUTED}" data-entity=${e.cop}>${m.text.cop}</text>`
        : nothing
    }
    ${
      today
        ? svg`<text x="172" y="278" text-anchor="middle" font-size="13" class="sub">today <tspan style="fill:${COP_TODAY}">${m.text.copToday}</tspan></text>`
        : nothing
    }
  </g>`;
}

export const hasCopBox = (c: Config) =>
  !!c.entities.cop || (!!c.entities.heat_today && !!c.entities.electric_today);
