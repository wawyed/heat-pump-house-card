import { describe, expect, it } from 'vitest';
import { buildModel } from '../src/model';
import type { Hass } from '../src/types';
import { allUnavailable, config, entities, hass, TANK } from './fixtures';

const model = (over = {}, h: Hass = hass()) => buildModel(h, config(over));
const at = (values: Record<string, string | number>, over = {}) => model(over, hass(values));

describe('model: behaviour carried over from the first version', () => {
  it('heating: water goes to the heating circuit and moves', () => {
    const m = model();
    expect(m.branch).toBe('heating');
    expect(m.flowing).toBe(true);
    expect(m.running).toBe(true);
    expect(m.mode).toBe('Heating');
  });
  it('heating: texts are formatted with units', () => {
    const t = model().text;
    expect(t.hz).toBe('34 → 38 Hz');
    expect(t.outside).toBe('7.0°C');
    expect(t.flow).toBe('33.4°C');
    expect(t.ret).toBe('29.1°C');
    expect(t.rate).toBe('8.6 L/min');
    expect(t.flowTarget).toBe('33.0°C');
    expect(t.room).toBe('21.7°C');
    expect(t.storeCharge).toBe('5.2 kWh · 63%');
    expect(t.storeTemp).toBe('56.6°C');
  });
  it('store fill follows the charge percent, clamped to 0..1', () => {
    expect(model().storeFill).toBe(0.63);
    expect(at({ 'sensor.spct': 140 }).storeFill).toBe(1);
    expect(at({ 'sensor.spct': -5 }).storeFill).toBe(0);
  });
  it('valve on sends the water to the store', () => {
    expect(at({ 'binary_sensor.valve': 'on' }).branch).toBe('store');
  });
  it('idle: no flow, no compressor, Hz reads Off', () => {
    const m = at({ 'sensor.hz': 0, 'sensor.thz': 0, 'sensor.rate': 0 });
    expect(m.flowing).toBe(false);
    expect(m.running).toBe(false);
    expect(m.text.hz).toBe('Off');
  });
  it('defrost and element flags', () => {
    const m = at({ 'binary_sensor.defrost': 'on', 'binary_sensor.element': 'on' });
    expect(m.defrost).toBe(true);
    expect(m.element).toBe(true);
  });
  it('everything unavailable: dashes, no branch, no throw', () => {
    const m = model({}, allUnavailable());
    expect(m.branch).toBeNull();
    expect(m.flowing).toBe(false);
    expect(m.text.flow).toBe('–');
    expect(m.text.hz).toBe('–');
    expect(m.text.storeCharge).toBe('–');
    expect(m.storeFill).toBe(0);
  });
  it('entities missing from hass behave like unavailable', () => {
    const m = model({}, { states: {} });
    expect(m.text.room).toBe('–');
    expect(m.branch).toBeNull();
  });
  it('power text: kW sensors and the 1000 W edge', () => {
    const t = model(
      {},
      hass({ 'sensor.pin': 0.476, 'sensor.hout': 999.6 }, { units: { 'sensor.pin': 'kW' } }),
    ).text;
    expect(t.powerIn).toBe('476 W');
    expect(t.heatOut).toBe('1.00 kW');
  });
  it('heating: power, heat and COP', () => {
    const m = model();
    expect(m.text.powerIn).toBe('460 W');
    expect(m.text.heatOut).toBe('1.92 kW');
    expect(m.text.cop).toBe('4.2');
    expect(m.copOk).toBe(true);
    expect(m.heatNegative).toBe(false);
  });
  it('heat is hidden when the compressor is off', () => {
    const m = at({ 'sensor.hz': 0, 'sensor.thz': 0, 'sensor.hout': 150, 'sensor.pin': 6.2 });
    expect(m.text.heatOut).toBe('–');
    expect(m.text.cop).toBe('–');
    expect(m.copOk).toBe(false);
    expect(m.text.powerIn).toBe('6 W');
  });
  it('defrost: negative heat, no live COP', () => {
    const m = at({ 'binary_sensor.defrost': 'on', 'sensor.hout': -3420 });
    expect(m.text.heatOut).toBe('−3.42 kW');
    expect(m.heatNegative).toBe(true);
    expect(m.text.cop).toBe('–');
    expect(m.copOk).toBe(false);
  });
  it('daily totals and COP today', () => {
    const t = model().text;
    expect(t.heatToday).toBe('11.0 kWh');
    expect(t.elecToday).toBe('3.20 kWh');
    expect(t.copToday).toBe('3.4');
  });
  it('COP today: dash below 0.1 kWh electricity or without heat', () => {
    expect(at({ 'sensor.htoday': 0.2, 'sensor.etoday': 0.05 }).text.copToday).toBe('–');
    expect(at({ 'sensor.htoday': 'unavailable' }).text.copToday).toBe('–');
    expect(at({ 'sensor.htoday': 'unavailable' }).text.heatToday).toBe('–');
  });
  it('heating mean temperature: only while water goes to the heating circuit', () => {
    expect(at({ 'sensor.ret': 29.2 }).text.heatingMean).toBe('31.3°C');
    expect(at({ 'binary_sensor.valve': 'on' }).text.heatingMean).toBe('–');
    expect(at({ 'sensor.rate': 0 }).text.heatingMean).toBe('–');
    expect(at({ 'binary_sensor.defrost': 'on' }).heatingMeanOk).toBe(true);
  });
  it('room target: climate setpoint attribute, sensor state, or dash', () => {
    const climate = hass({}, { attributes: { 'climate.heating': { temperature: 21 } } });
    expect(model({}, climate).text.roomTarget).toBe('21.0°C');
    const sensor = model({ heating: { room_target: 'sensor.rt' } }, hass({ 'sensor.rt': 20.5 }));
    expect(sensor.text.roomTarget).toBe('20.5°C');
    expect(model().text.roomTarget).toBe('–');
  });
  it('on/off icons: any state but off is on', () => {
    expect(model().heatingOn).toBe(true);
    expect(model().storeOn).toBe(false);
    expect(at({ 'water_heater.hw': 'eco' }).storeOn).toBe(true);
    expect(at({ 'climate.heating': 'auto' }).heatingOn).toBe(true);
  });
  it('on/off icons: unavailable or not configured is null', () => {
    expect(at({ 'climate.heating': 'unavailable' }).heatingOn).toBeNull();
    expect(model({ store: { type: 'tank' } }).storeOn).toBeNull();
  });
  it('status text comes from the status entity', () => {
    expect(at({ 'sensor.status': 'Preheating' }).status).toBe('Preheating');
  });
  it('status colour: built-in by word, overridable per status', () => {
    expect(at({ 'sensor.status': 'Defrost' }).statusColor).toBe('#4fc3f7');
    expect(at({ 'sensor.status': 'Safety stop' }).statusColor).toBe('#e57373');
    expect(model({ status_colors: { Heating: 'pink' } }).statusColor).toBe('pink');
    expect(at({ 'sensor.status': 'Something new' }).statusColor).toBeNull();
  });
  it('no status entity: Defrost when defrosting, else nothing', () => {
    const noStatus = entities({ status: undefined });
    expect(at({ 'binary_sensor.defrost': 'on' }, noStatus).status).toBe('Defrost');
    expect(model(noStatus).status).toBeNull();
  });
  it('delta T: flow minus return; dash when either is missing', () => {
    expect(model().text.dt).toBe('ΔT 4.3°C');
    expect(at({ 'sensor.ret': 'unavailable' }).text.dt).toBe('ΔT –');
  });
  it('Hz parts: actual and target separately; none when off or missing', () => {
    expect(model().hzParts).toEqual({ now: '34', target: '38 Hz' });
    expect(at({ 'sensor.thz': 'unavailable' }).hzParts).toBeNull();
    expect(at({ 'sensor.hz': 0, 'sensor.thz': 0 }).hzParts).toBeNull();
  });
  it('Hz: one number when actual and target match after rounding', () => {
    const m = at({ 'sensor.hz': 16, 'sensor.thz': 16.2 });
    expect(m.text.hz).toBe('16 Hz');
    expect(m.hzParts).toBeNull();
    expect(at({ 'sensor.thz': 'unavailable' }).text.hz).toBe('34 Hz');
  });
});

describe('model: optional parts, units and valve states', () => {
  const noValve = entities({ valve: undefined });

  it('no store: water always goes to heating', () => {
    expect(at({ 'binary_sensor.valve': 'on' }, { store: undefined }).branch).toBe('heating');
  });
  it('no store and no heating: no branch', () => {
    expect(model({ store: undefined, heating: undefined }).branch).toBeNull();
  });
  it('store and heating, no valve: neither', () => {
    expect(model(noValve).branch).toBeNull();
  });
  it('store, no heating, no valve: store', () => {
    expect(model({ ...noValve, heating: undefined }).branch).toBe('store');
  });
  it('text valve states match ignoring case', () => {
    const over = { valve_store_state: ['dhw'] };
    expect(at({ 'binary_sensor.valve': 'DHW' }, over).branch).toBe('store');
    expect(at({ 'binary_sensor.valve': 'CH' }, over).branch).toBe('heating');
    expect(at({ 'binary_sensor.valve': 'unavailable' }, over).branch).toBeNull();
  });
  it('no compressor sensor: running above 100 W', () => {
    const over = entities({ compressor_hz: undefined, target_hz: undefined });
    expect(at({ 'sensor.pin': 101 }, over).running).toBe(true);
    expect(at({ 'sensor.pin': 100 }, over).running).toBe(false);
  });
  it('neither compressor nor power: heat and COP dashes', () => {
    const m = model(entities({ compressor_hz: undefined, power_in: undefined }));
    expect(m.running).toBe(false);
    expect(m.text.heatOut).toBe('–');
    expect(m.text.cop).toBe('–');
  });
  it('no flow sensor: flowing follows running, at a middling speed', () => {
    const over = entities({ flow_rate: undefined });
    expect(model(over).flowing).toBe(true);
    expect(model(over).rate).toBe(10);
    expect(at({ 'sensor.hz': 0 }, over).flowing).toBe(false);
  });
  it('flow rate in m³/h keeps its unit and animates', () => {
    const m = model({}, hass({ 'sensor.rate': 0.6 }, { units: { 'sensor.rate': 'm³/h' } }));
    expect(m.text.rate).toBe('0.6 m³/h');
    expect(m.flowing).toBe(true);
    expect(m.rate).toBeCloseTo(10);
  });
  it('°F sensors', () => {
    const f = { units: { 'sensor.flow': '°F', 'sensor.ret': '°F' } };
    const t = model({}, hass({ 'sensor.flow': 95, 'sensor.ret': 86 }, f)).text;
    expect(t.flow).toBe('95.0°F');
    expect(t.dt).toBe('ΔT 9.0°F');
    expect(t.heatingMean).toBe('90.5°F');
  });
  it('mixed units: the return is converted', () => {
    const o = { units: { 'sensor.flow': '°C', 'sensor.ret': '°F' } };
    const t = model({}, hass({ 'sensor.flow': 35, 'sensor.ret': 86 }, o)).text;
    expect(t.dt).toBe('ΔT 5.0°C');
    expect(t.heatingMean).toBe('32.5°C');
  });
  it('system unit used when the sensor has none, and for climate setpoints', () => {
    const t = model(
      {},
      hass(
        { 'sensor.out': 45 },
        { systemUnit: '°F', attributes: { 'climate.heating': { temperature: 70 } } },
      ),
    ).text;
    expect(t.outside).toBe('45.0°F');
    expect(t.roomTarget).toBe('70.0°F');
  });
  it('COP today converts Wh', () => {
    const t = model({}, hass({ 'sensor.htoday': 11000 }, { units: { 'sensor.htoday': 'Wh' } })).text;
    expect(t.copToday).toBe('3.4');
    expect(t.heatToday).toBe('11.0 kWh');
  });
  it('store charge shows only what is configured', () => {
    expect(model({ store: { type: 'phase_change', percent: 'sensor.spct' } }).text.storeCharge).toBe('63%');
    expect(model({ store: { type: 'phase_change' } }).storeFill).toBeNull();
  });
  it('tank readings in °C', () => {
    const h = hass({ 'sensor.top': 140, 'sensor.bottom': 'unavailable' }, { units: { 'sensor.top': '°F' } });
    const m = buildModel(h, config({}, TANK));
    expect(m.tankTempsC).toEqual([60, null]);
    expect(m.text.storeTemp).toBe('140.0°F');
    expect(m.text.storeTempBottom).toBe('–');
  });
});
