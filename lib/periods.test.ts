import { getPeriodRange, getBuckets } from './periods';

describe('getPeriodRange', () => {
  it('mingguan returns Monday-Sunday of the reference week', () => {
    const ref = new Date(2026, 7, 6); // Thu 6 Aug 2026
    expect(getPeriodRange('mingguan', ref)).toEqual({ startISO: '2026-08-03', endISO: '2026-08-09' });
  });

  it('bulanan returns first-to-last day of the reference month', () => {
    const ref = new Date(2026, 7, 6);
    expect(getPeriodRange('bulanan', ref)).toEqual({ startISO: '2026-08-01', endISO: '2026-08-31' });
  });

  it('tahunan returns Jan 1-Dec 31 of the reference year', () => {
    const ref = new Date(2026, 7, 6);
    expect(getPeriodRange('tahunan', ref)).toEqual({ startISO: '2026-01-01', endISO: '2026-12-31' });
  });
});

describe('getBuckets', () => {
  it('mingguan returns 7 daily buckets', () => {
    const ref = new Date(2026, 7, 6);
    const buckets = getBuckets('mingguan', ref);
    expect(buckets).toHaveLength(7);
    expect(buckets[0]).toEqual({ label: 'Sen', startISO: '2026-08-03', endISO: '2026-08-03' });
    expect(buckets[6]).toEqual({ label: 'Min', startISO: '2026-08-09', endISO: '2026-08-09' });
  });

  it('bulanan returns weekly buckets covering the whole month with no gaps', () => {
    const ref = new Date(2026, 7, 6);
    const buckets = getBuckets('bulanan', ref);
    expect(buckets[0].startISO).toBe('2026-08-01');
    expect(buckets[buckets.length - 1].endISO).toBe('2026-08-31');
  });

  it('tahunan returns 12 monthly buckets', () => {
    const ref = new Date(2026, 7, 6);
    const buckets = getBuckets('tahunan', ref);
    expect(buckets).toHaveLength(12);
    expect(buckets[0]).toEqual({ label: 'Jan', startISO: '2026-01-01', endISO: '2026-01-31' });
    expect(buckets[11]).toEqual({ label: 'Des', startISO: '2026-12-01', endISO: '2026-12-31' });
  });
});
