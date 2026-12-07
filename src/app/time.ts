export type Unit = 'hours' | 'weeks' | 'years';

const HOUR = 3_600_000;
const UNIT_MS: Record<Unit, number> = {
  hours: HOUR,
  weeks: 7 * 24 * HOUR,
  years: 365.2425 * 24 * HOUR,
};

/** 'YYYY-MM-DD' -> local midnight timestamp (Date.parse on a bare date would be UTC). */
export const parseDay = (iso: string) => Date.parse(`${iso}T00:00`);

/** Today as 'YYYY-MM-DD' in local time. */
export const todayIso = (now = Date.now()) => {
  const d = new Date(now);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** 'jj/mm/aaaa' -> 'YYYY-MM-DD', or null when it is not a real date. */
export function frToIso(fr: string): string | null {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(fr);
  if (!m) return null;
  const [, dd, mm, yyyy] = m;
  const d = new Date(+yyyy, +mm - 1, +dd);
  // Date rolls 31/02 over to March; years outside 1900-2199 can only be typos (and would blow up the grid).
  const real = d.getDate() === +dd && d.getMonth() === +mm - 1 && +yyyy >= 1900 && +yyyy < 2200;
  return real ? `${yyyy}-${mm}-${dd}` : null;
}

export const isoToFr = (iso: string) => iso.split('-').reverse().join('/');

/** Completed years from one 'YYYY-MM-DD' day to another, i.e. an age. */
export const yearsBetween = (from: string, to: string) =>
  +to.slice(0, 4) - +from.slice(0, 4) - (to.slice(5) < from.slice(5) ? 1 : 0);

/** 'YYYY-MM-DD' plus whole years; Date.UTC moves a 29/02 start to 01/03 in non-leap years. */
export const addYears = (iso: string, years: number) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y + years, m - 1, d)).toISOString().slice(0, 10);
};

/** Digits only, slashes added while typing: '140719' -> '14/07/19'. */
export const maskDay = (raw: string) => {
  const d = raw.replace(/\D/g, '').slice(0, 8);
  return [d.slice(0, 2), d.slice(2, 4), d.slice(4)].filter(Boolean).join('/');
};

export function lifeStats(birth: string, death: string, now: number, unit: Unit) {
  const start = parseDay(birth);
  const end = parseDay(death);
  const clamped = Math.min(Math.max(now, start), end);
  const size = UNIT_MS[unit];
  return {
    lived: Math.floor((clamped - start) / size),
    remaining: Math.floor((end - clamped) / size),
    total: Math.round((end - start) / size),
    ratio: (clamped - start) / (end - start),
  };
}
