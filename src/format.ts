import type { States } from './types';

export const DASH = '–';

const MISSING = ['unavailable', 'unknown', 'none', ''];

export function raw(states: States, id?: string): string | null {
  const s = id ? states[id] : undefined;
  if (!s || s.state === undefined || MISSING.includes(String(s.state))) return null;
  return String(s.state);
}

export function num(states: States, id?: string): number | null {
  const v = raw(states, id);
  if (v === null) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

export function unitOf(states: States, id?: string): string | undefined {
  const unit = id ? states[id]?.attributes?.unit_of_measurement : undefined;
  return typeof unit === 'string' ? unit : undefined;
}

export function fmt(n: number | null, decimals: number, unit: string): string {
  return n === null ? DASH : `${n.toFixed(decimals)}${unit}`;
}

/** "476 W" below 1000 W (after rounding), else "2.23 kW"; negative values get a real minus sign. */
export function power(watts: number | null): string {
  if (watts === null || !Number.isFinite(watts)) return DASH;
  const sign = watts < 0 ? '−' : '';
  const a = Math.round(Math.abs(watts));
  return a < 1000 ? `${sign}${a} W` : `${sign}${(Math.abs(watts) / 1000).toFixed(2)} kW`;
}

function scaled(states: States, id: string | undefined, factors: Record<string, number>): number | null {
  const n = num(states, id);
  if (n === null) return null;
  return n * (factors[unitOf(states, id) ?? ''] ?? 1);
}

/** Power in W. Sensors without a known unit are taken to be in W already. */
export const watts = (states: States, id?: string) => scaled(states, id, { kW: 1000, MW: 1e6 });

/** Energy in kWh. Sensors without a known unit are taken to be in kWh already. */
export const kwh = (states: States, id?: string) => scaled(states, id, { Wh: 0.001, MWh: 1000 });

const LPM: Record<string, number> = { 'm³/h': 1000 / 60, 'gal/min': 3.785411784 };

/** Flow rate in L/min; unknown units are treated as L/min. */
export const toLpm = (value: number, unit?: string) => value * (LPM[unit ?? ''] ?? 1);

export function convertTemp(v: number, from: string, to: string): number {
  if (from === to) return v;
  if (from === '°F' && to === '°C') return ((v - 32) * 5) / 9;
  if (from === '°C' && to === '°F') return (v * 9) / 5 + 32;
  return v;
}

/** Width of a value pill: grows with its text, at least 96. */
export const pillWidth = (text: string) => Math.max(96, Math.round(34 + text.length * 10.4));
