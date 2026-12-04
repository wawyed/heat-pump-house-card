import { css, html, nothing, svg } from 'lit';
import { areaOwnsTaps } from '../actions';
import type { Config, Model, StoreConfig } from '../types';
import { dayColour, dayTotal, ent, pill, pipe, powerIcon, returnColour } from './common';
import { AMBER, AREAS, COLD, HEAT_TODAY, HOT, IDLE, MUTED, PRIMARY } from './constants';
import { drawHeating } from './heating';
import { drawPhaseStore } from './phase-store';
import { drawTankStore } from './tank-store';
import { drawUnit, hasCopBox } from './unit';

export const cardStyles = css`
  :host { display: block; }
  :host([light]) {
    --hp-air: #00838f; --hp-air-idle: #546e7a; --hp-elec: #b28704;
    --hp-heat-today: #bf360c; --hp-elec-today: #8d6e00; --hp-cop-today: #2e7d32;
  }
  ha-card { display: block; padding: 8px 8px 4px; }
  svg { width: 100%; height: auto; display: block; max-height: 480px; }
  /* Only values and tap areas take taps; drawing lets them through to the area underneath. */
  svg * { pointer-events: none; }
  .hit { pointer-events: all; }
  [data-entity], [data-entity] *, [data-area], [data-area] * { pointer-events: auto; cursor: pointer; }
  text[data-entity] { pointer-events: auto; pointer-events: bounding-box; }
  text { font-family: var(--ha-font-family-body, Roboto, system-ui, sans-serif); fill: var(--primary-text-color, #e1e1e1); }
  .name {
    font: 14px/18px var(--ha-font-family-body, Roboto, system-ui, sans-serif); color: var(--primary-text-color, #e1e1e1);
    text-align: center; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .sub { fill: var(--secondary-text-color, #9b9b9b); }
  .box { fill: var(--secondary-background-color, rgba(127,127,127,.08)); stroke: var(--divider-color, #3a4048); }
  .pipe { fill: none; stroke-width: 5; stroke-linecap: round; stroke-linejoin: round; }
  .move { stroke-dasharray: 9 6; animation: flow var(--flow-duration, 1s) linear infinite; }
  @keyframes flow { to { stroke-dashoffset: -15; } }
  .fan { transform-origin: 54px 122px; }
  .spin { animation: spin 1.2s linear infinite; }
  @keyframes spin { to { transform: rotate(360deg); } }
  .hit { fill: transparent; stroke: none; outline: none; -webkit-tap-highlight-color: transparent; }
  .hit:focus-visible { stroke: var(--primary-color, #03a9f4); stroke-width: 2; }
  @media (prefers-reduced-motion: reduce) { .move, .spin { animation: none; } }
`;

/** Whether the three-way valve is drawn. It also decides where the supply pipes start. */
const hasValve = (c: Config) => !!c.store && (!!c.heating || !!c.entities.valve);

function drawAreas(c: Config) {
  const shown = {
    unit: true,
    pipes: !!c.heating || !!c.store,
    heating: !!c.heating,
    store: !!c.store,
    stats: hasCopBox(c),
  };
  return (Object.keys(AREAS) as (keyof typeof AREAS)[])
    .filter((a) => shown[a] && areaOwnsTaps(c, a))
    .map((a) => {
      const [x, y, width, height] = AREAS[a];
      return svg`<rect class="hit" data-area=${a} x=${x} y=${y} width=${width} height=${height} rx="8" role="button" tabindex="0" aria-label=${a}/>`;
    });
}

/** Heat out, then flow and return between the unit and the valve. */
function drawPipes(m: Model, c: Config, flowColour: string) {
  const e = c.entities;
  const run = m.running;
  const heatColour = !run ? IDLE : m.heatNegative ? COLD : HOT;
  const circuits = !!c.heating || !!c.store;
  const label = (y: number, text: string, entity: string, size: number, colour?: string) =>
    colour === undefined
      ? svg`<text x="172" y=${y} text-anchor="middle" font-size=${size} class="sub" data-entity=${entity}>${text}</text>`
      : svg`<text x="172" y=${y} text-anchor="middle" font-size=${size} font-weight="500" style=${colour ? `fill:${colour}` : ''} data-entity=${entity}>${text}</text>`;
  return svg`
    ${
      circuits
        ? svg`${pipe(hasValve(c) ? 'M100 96 H241' : 'M100 96 H252', m.flowing ? flowColour : IDLE, m.flowing)}
            ${pipe('M272 184 H100', returnColour(m.flowing), m.flowing)}`
        : nothing
    }
    ${
      e.heat_out
        ? svg`<g data-part="heat-out">${pill({ cx: 172, cy: 96, colour: heatColour, text: m.text.heatOut, textColour: run ? heatColour : MUTED, icon: 'fire', entity: e.heat_out })}</g>`
        : nothing
    }
    ${e.flow_temp ? label(128, m.text.flow, e.flow_temp, 16, m.flowing ? flowColour : '') : nothing}
    ${e.flow_rate ? label(144, m.text.rate, e.flow_rate, 12) : nothing}
    ${e.flow_temp && e.return_temp ? label(158, m.text.dt, e.return_temp, 12) : nothing}
    ${e.flow_target ? label(172, `target ${m.text.flowTarget}`, e.flow_target, 12) : nothing}
    ${e.return_temp ? label(206, m.text.ret, e.return_temp, 16, m.flowing ? COLD : '') : nothing}
    ${
      e.heat_today
        ? svg`<g data-part="heat-today">${dayTotal(172, 50, m.text.heatToday, 'HEAT TODAY', dayColour(run, HEAT_TODAY), e.heat_today)}</g>`
        : nothing
    }`;
}

function drawValve(m: Model, c: Config, flowColour: string) {
  if (!hasValve(c)) return nothing;
  const rotation = m.branch === 'store' ? 180 : m.branch === 'heating' ? 0 : 90;
  const fill = m.branch ? (m.flowing ? flowColour : PRIMARY) : IDLE;
  return svg`<g data-part="valve">
    <circle cx="252" cy="96" r="11" class="box" data-entity=${ent(c.entities.valve)}/>
    <path d="M246 100 L252 90 L258 100 Z" fill=${fill} transform="rotate(${rotation} 252 96)"/>
  </g>`;
}

function drawStore(m: Model, c: Config, flowColour: string) {
  const store: StoreConfig | undefined = c.store;
  if (!store) return nothing;
  const lit = m.flowing && m.branch === 'store';
  const supply = hasValve(c) ? 'M252 107 V226 H290' : 'M252 96 V226 H290';
  const stroke = m.element ? AMBER : lit ? HOT : null;
  return svg`<g data-part="store">
    ${pipe(supply, lit ? flowColour : IDLE, lit)}
    ${(store.type === 'tank' ? drawTankStore : drawPhaseStore)(m, store, c, stroke)}
    ${
      m.element
        ? svg`<text x="342" y="171" text-anchor="middle" font-size="12" font-weight="600" style="fill:${AMBER}" data-entity=${ent(store.element)}>⚡ element on</text>`
        : nothing
    }
    ${pipe('M290 262 H272 V184', returnColour(lit), lit)}
    ${powerIcon(c, 'store_switch', store.switch, 179, m.storeOn)}
  </g>`;
}

/** Model + config -> the card (400x300 drawing). */
export function drawCard(m: Model, c: Config) {
  const flowColour = m.defrost ? COLD : HOT;
  const duration = Math.min(3, Math.max(0.4, 12 / Math.max(m.rate, 0.1))).toFixed(2);
  const heatingSupply = hasValve(c) ? 'M252 85 V34 H290' : 'M252 96 V34 H290';
  const label = `Heat pump: ${m.mode}, ${m.text.hz}, heat ${m.text.heatOut}, electricity ${m.text.powerIn}, COP ${m.text.cop}`;
  // The element label sits above the store box, after the pipes, so it stays readable.
  return html`<ha-card><svg viewBox="0 0 400 300" role="img" aria-label=${label} style="--flow-duration:${duration}s">
    ${drawAreas(c)}
    ${drawUnit(m, c)}
    ${drawPipes(m, c, flowColour)}
    ${drawValve(m, c, flowColour)}
    ${drawHeating(m, c, flowColour, heatingSupply)}
    ${drawStore(m, c, flowColour)}
  </svg></ha-card>`;
}
