import {
  addYears,
  frToIso,
  isoToFr,
  lifeStats,
  maskDay,
  parseDay,
  todayIso,
  yearsBetween,
} from './time';

describe('ages', () => {
  it('counts completed years', () => {
    expect(yearsBetween('1992-07-14', '2026-07-13')).toBe(33);
    expect(yearsBetween('1992-07-14', '2026-07-14')).toBe(34);
  });

  it('adds years, moving 29/02 to 01/03 in non-leap years', () => {
    expect(addYears('1992-07-14', 80)).toBe('2072-07-14');
    expect(addYears('2000-02-29', 80)).toBe('2080-02-29');
    expect(addYears('2000-02-29', 81)).toBe('2081-03-01');
    expect(yearsBetween('2000-02-29', addYears('2000-02-29', 81))).toBe(81);
  });
});

describe('jj/mm/aaaa dates', () => {
  it('converts to and from ISO', () => {
    expect(frToIso('14/07/1992')).toBe('1992-07-14');
    expect(frToIso('29/02/2000')).toBe('2000-02-29');
    expect(isoToFr('1992-07-14')).toBe('14/07/1992');
  });

  it('rejects incomplete, impossible or absurd dates', () => {
    expect(frToIso('14/07/92')).toBeNull();
    expect(frToIso('31/02/2000')).toBeNull();
    expect(frToIso('00/13/2000')).toBeNull();
    expect(frToIso('01/01/0001')).toBeNull();
  });

  it('masks typed input', () => {
    expect(maskDay('1')).toBe('1');
    expect(maskDay('140')).toBe('14/0');
    expect(maskDay('14/07/')).toBe('14/07');
    expect(maskDay('14a07199255')).toBe('14/07/1992');
  });
});

describe('lifeStats', () => {
  const now = parseDay('2020-01-01');

  it('counts lived and remaining years', () => {
    const s = lifeStats('2000-01-01', '2080-01-01', now, 'years');
    expect(s.lived).toBe(20);
    expect(s.remaining).toBe(60);
    expect(s.total).toBe(80);
    expect(s.ratio).toBeCloseTo(0.25, 2);
  });

  it('counts hours exactly', () => {
    const s = lifeStats('2019-12-31', '2020-01-02', now, 'hours');
    expect(s).toEqual({ lived: 24, remaining: 24, total: 48, ratio: 0.5 });
  });

  it('clamps when past the end date', () => {
    const s = lifeStats('2000-01-01', '2010-01-01', now, 'weeks');
    expect(s.remaining).toBe(0);
    expect(s.ratio).toBe(1);
  });

  it('formats today locally', () => {
    expect(todayIso(parseDay('2026-03-09'))).toBe('2026-03-09');
  });
});
