import Decimal from 'break_infinity.js';

const SUFFIXES = ['', 'k', 'm', 'b', 't', 'qa', 'qi', 'sx'];

type Num = Decimal | number;

function trim(n: number, decimals: number): string {
  return n.toFixed(decimals).replace(/\.?0+$/, '');
}

export function fmt(value: Num): string {
  const d = value instanceof Decimal ? value : new Decimal(value);
  if (!Number.isFinite(d.m) || !Number.isFinite(d.e)) return '0';
  if (d.lt(0)) return `-${fmt(d.neg())}`;
  if (d.lt(1000)) {
    const n = d.toNumber();
    return n >= 100 ? String(Math.floor(n)) : trim(n, 2);
  }
  const exp = d.e;
  if (exp >= 24) return `${d.m.toFixed(2)}e${exp}`;
  const group = Math.floor(exp / 3);
  const scaled = d.m * 10 ** (exp - group * 3);
  return `${scaled.toFixed(2)}${SUFFIXES[group]}`;
}

export function fmtPct(fraction: number): string {
  return `${trim(fraction * 100, 1)}%`;
}
