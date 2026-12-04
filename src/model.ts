import { convertTemp, DASH, fmt, kwh, num, power, raw, toLpm, unitOf, watts } from './format';
import type { Branch, Config, Hass, Model } from './types';

/** Status colours by keyword (first match wins); status_colors overrides by exact status. */
const STATUS_COLORS: [RegExp, string][] = [
  [/defrost|de-?ice/i, '#4fc3f7'],
  [/safety|error|fault|alarm|recovery|stop/i, '#e57373'],
  [/pre-?heat|boost|fill/i, '#ffb74d'],
  [/hot water|dhw|tank/i, '#ffb74d'],
  [/heat/i, '#ff7043'],
  [/cool/i, '#4fc3f7'],
  [/idle|off|paused|standby|rest/i, '#9e9e9e'],
];

/** Assumed flow when there is no flow sensor, so the pipes move at a middling speed. */
const NOMINAL_LPM = 10;
const FLOWING_LPM = 0.5;
const RUNNING_WATTS = 100;

function statusColor(text: string | null, config: Config): string | null {
  if (!text) return null;
  return config.statusColors[text] || (STATUS_COLORS.find(([re]) => re.test(text))?.[1] ?? null);
}

export function buildModel(hass: Hass, config: Config): Model {
  const states = hass.states;
  const e = config.entities;
  const heating = config.heating;
  const store = config.store;
  const systemUnit = hass.config?.unit_system?.temperature ?? '°C';

  const onOff = (id?: string) => {
    const v = raw(states, id);
    return v === null ? null : v === 'on';
  };
  /** Power icons: true unless the state is 'off'. */
  const enabled = (id?: string) => {
    const v = raw(states, id);
    return v === null ? null : v !== 'off';
  };
  const temp = (id?: string) => ({ value: num(states, id), unit: unitOf(states, id) ?? systemUnit });
  const tempText = (t: { value: number | null; unit: string }) => fmt(t.value, 1, t.unit);
  /** A climate or water heater entity's set temperature, else the entity's state. */
  const setpoint = (id?: string) => {
    if (!id || !/^(climate|water_heater)\./.test(id)) return temp(id);
    const v = states[id]?.attributes?.temperature;
    const n = v === null || v === undefined ? NaN : Number(v);
    return { value: Number.isFinite(n) ? n : null, unit: systemUnit };
  };

  const hz = num(states, e.compressor_hz);
  const targetHz = num(states, e.target_hz);
  let hzText: string;
  let hzParts: Model['hzParts'] = null;
  if (hz === null) hzText = DASH;
  else if (hz === 0 && (targetHz === null || targetHz === 0)) hzText = 'Off';
  else if (targetHz === null || Math.round(hz) === Math.round(targetHz)) hzText = `${Math.round(hz)} Hz`;
  else {
    hzParts = { now: `${Math.round(hz)}`, target: `${Math.round(targetHz)} Hz` };
    hzText = `${hzParts.now} → ${hzParts.target}`;
  }

  const powerIn = watts(states, e.power_in);
  const running = e.compressor_hz ? hz !== null && hz > 0 : powerIn !== null && powerIn > RUNNING_WATTS;

  const rate = num(states, e.flow_rate);
  const rateUnit = unitOf(states, e.flow_rate) ?? 'L/min';
  const lpm = rate === null ? 0 : toLpm(rate, rateUnit);
  const flowing = e.flow_rate ? lpm > FLOWING_LPM : running;

  let branch: Branch | null;
  if (!store) branch = heating ? 'heating' : null;
  else if (e.valve) {
    const v = raw(states, e.valve);
    branch = v === null ? null : config.valveStoreStates.includes(v.toLowerCase()) ? 'store' : 'heating';
  } else branch = heating ? null : 'store';

  const flowT = temp(e.flow_temp);
  const retT = temp(e.return_temp);
  /** The return temperature in the flow sensor's unit. */
  const ret = retT.value === null ? null : convertTemp(retT.value, retT.unit, flowT.unit);
  const both = flowT.value !== null && ret !== null ? { flow: flowT.value, ret } : null;

  const defrost = onOff(e.defrost) === true;
  const status = e.status ? raw(states, e.status) : defrost ? 'Defrost' : null;
  const heat = watts(states, e.heat_out);
  const cop = num(states, e.cop);
  const copOk = running && !defrost && cop !== null;
  const heatingMeanOk = branch === 'heating' && flowing && both !== null;

  const heatToday = kwh(states, e.heat_today);
  const elecToday = kwh(states, e.electric_today);

  const percent = num(states, store?.percent);
  const energy = kwh(states, store?.energy);
  const charge: string[] = [];
  if (energy !== null) charge.push(`${energy.toFixed(1)} kWh`);
  if (percent !== null) charge.push(`${Math.round(percent)}%`);

  const tankTempsC = [store?.temperature, store?.temperature_bottom]
    .filter((id): id is string => !!id)
    .map((id) => {
      const t = temp(id);
      return t.value === null ? null : convertTemp(t.value, t.unit, '°C');
    });

  return {
    mode: raw(states, e.mode) || DASH,
    status,
    statusColor: statusColor(status, config),
    hzParts,
    running,
    flowing,
    rate: e.flow_rate ? lpm : running ? NOMINAL_LPM : 0,
    branch,
    defrost,
    copOk,
    heatingMeanOk,
    heatNegative: running && heat !== null && heat < 0,
    element: onOff(store?.element) === true,
    heatingOn: enabled(heating?.switch),
    storeOn: enabled(store?.switch),
    storeFill: store?.percent ? Math.min(1, Math.max(0, (percent ?? 0) / 100)) : null,
    tankTempsC,
    text: {
      hz: hzText,
      outside: tempText(temp(e.outside)),
      flow: tempText(flowT),
      ret: tempText(retT),
      rate: fmt(rate, 1, ` ${rateUnit}`),
      dt: `ΔT ${both ? `${(both.flow - both.ret).toFixed(1)}${flowT.unit}` : DASH}`,
      flowTarget: tempText(temp(e.flow_target)),
      room: tempText(temp(heating?.room_temperature)),
      roomTarget: tempText(setpoint(heating?.room_target)),
      heatingMean: heatingMeanOk && both ? `${((both.flow + both.ret) / 2).toFixed(1)}${flowT.unit}` : DASH,
      storeCharge: charge.length ? charge.join(' · ') : DASH,
      storeTemp: tempText(temp(store?.temperature)),
      storeTempBottom: tempText(temp(store?.temperature_bottom)),
      storeTarget: tempText(setpoint(store?.target)),
      powerIn: power(powerIn),
      heatOut: running ? power(heat) : DASH,
      cop: copOk && cop !== null ? cop.toFixed(1) : DASH,
      heatToday: fmt(heatToday, 1, ' kWh'),
      elecToday: fmt(elecToday, 2, ' kWh'),
      copToday:
        heatToday !== null && elecToday !== null && elecToday >= 0.1
          ? (heatToday / elecToday).toFixed(1)
          : DASH,
    },
  };
}
