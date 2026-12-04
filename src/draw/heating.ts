import { nothing, svg } from 'lit';
import type { Config, Model } from '../types';
import { boxName, ent, pipe, powerIcon, returnColour } from './common';
import { ICON, IDLE, MUTED, PRIMARY } from './constants';

const FINS = Array.from({ length: 9 }, (_, i) => 302 + i * 10);

const row = (
  y: number,
  icon: string,
  colour: string,
  text: string,
  size: number,
  weight: number,
  entity?: string,
) =>
  svg`<path d=${icon} transform="translate(299 ${y - 15}) scale(.75)" style="fill:${colour}"/>
    <text x="322" y=${y} font-size=${size} font-weight=${weight} style="fill:${colour}" data-entity=${ent(entity)}>${text}</text>`;

/** The heating circuit: supply pipe, box and return pipe. */
export function drawHeating(m: Model, c: Config, flowColour: string, supply: string) {
  const heating = c.heating;
  if (!heating) return nothing;
  const lit = m.flowing && m.branch === 'heating';
  const supplyColour = lit ? flowColour : IDLE;
  const mean = !!c.entities.flow_temp && !!c.entities.return_temp;
  return svg`<g data-part="heating">
    ${pipe(supply, supplyColour, lit)}
    <rect x="290" y="12" width="104" height="134" rx="8" class="box" style=${lit ? `stroke:${flowColour}` : ''}/>
    <g stroke=${supplyColour} stroke-width="2">${FINS.map((x) => svg`<line x1=${x} y1="38" x2=${x} y2="56"/>`)}</g>
    ${boxName(heating.name, 31, !!heating.switch)}
    ${mean ? row(80, ICON.radiator, m.heatingMeanOk ? flowColour : MUTED, m.text.heatingMean, 17, 700) : nothing}
    ${heating.room_temperature ? row(106, ICON.home, PRIMARY, m.text.room, 16, 500, heating.room_temperature) : nothing}
    ${heating.room_target ? row(132, ICON.thermostat, MUTED, m.text.roomTarget, 16, 500, heating.room_target) : nothing}
    ${pipe('M290 70 H272 V184', returnColour(lit), lit)}
    ${powerIcon(c, 'heating_switch', heating.switch, 13, m.heatingOn)}
  </g>`;
}
