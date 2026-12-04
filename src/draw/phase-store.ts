import { nothing, svg } from 'lit';
import type { Config, Model, StoreConfig } from '../types';
import { boxName, ent } from './common';
import { AMBER, IDLE } from './constants';

/** A phase change store: a box with a charge bar, the energy / percent and a temperature. */
export function drawPhaseStore(m: Model, store: StoreConfig, _c: Config, stroke: string | null) {
  const bar =
    m.storeFill === null
      ? nothing
      : svg`<rect x="298" y="208" width="88" height="16" rx="4" fill=${IDLE} opacity=".35"/>
          <rect data-bar x="298" y="208" width=${(88 * m.storeFill).toFixed(1)} height="16" rx="4" fill=${AMBER} data-entity=${ent(store.percent)}/>`;
  return svg`<rect x="290" y="178" width="104" height="106" rx="8" class="box" style=${stroke ? `stroke:${stroke}` : ''}/>
    ${boxName(store.name, 198, !!store.switch)}
    ${bar}
    ${
      store.energy || store.percent
        ? svg`<text x="342" y="246" text-anchor="middle" font-size="14" font-weight="500" data-entity=${ent(store.energy ?? store.percent)}>${m.text.storeCharge}</text>`
        : nothing
    }
    ${
      store.temperature
        ? svg`<text x="342" y="268" text-anchor="middle" font-size="13" class="sub" data-entity=${store.temperature}>${m.text.storeTemp}</text>`
        : nothing
    }`;
}
