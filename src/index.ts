import { HeatPumpHouseCard } from './card';
import { HeatPumpHouseCardEditor } from './editor';

const TYPE = 'heat-pump-house-card';

if (!customElements.get(`${TYPE}-editor`)) customElements.define(`${TYPE}-editor`, HeatPumpHouseCardEditor);

if (!customElements.get(TYPE)) {
  customElements.define(TYPE, HeatPumpHouseCard);
  const w = window as unknown as { customCards?: object[] };
  w.customCards = w.customCards || [];
  w.customCards.push({
    type: TYPE,
    name: 'Heat pump card',
    description: 'Live diagram of a heat pump with a heating circuit and a water tank or phase change store.',
    preview: true,
  });
}
