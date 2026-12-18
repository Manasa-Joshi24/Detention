import { describe, expect, it } from 'vitest';
import { formatFinishedAt, formatFinishedAtFull } from '../achievement';

// 2026-12-18T15:44:00Z is 9:14 PM on 18 Dec in IST (UTC+5:30).
const evening = Date.UTC(2026, 11, 18, 15, 44);
// 2026-12-18T19:00:00Z is already 12:30 AM on 19 Dec in IST.
const pastMidnight = Date.UTC(2026, 11, 18, 19, 0);

describe('formatFinishedAt', () => {
  it('shows the IST clock time for the daily board', () => {
    expect(formatFinishedAt(evening, 'time')).toBe('9:14 PM');
    expect(formatFinishedAt(pastMidnight, 'time')).toBe('12:30 AM');
  });

  it('shows the IST date for the all-time board', () => {
    expect(formatFinishedAt(evening, 'date')).toBe('18 Dec 2026');
    expect(formatFinishedAt(pastMidnight, 'date')).toBe('19 Dec 2026');
  });

  it('falls back for missing timestamps', () => {
    expect(formatFinishedAt(0, 'date')).toBe('--');
    expect(formatFinishedAt(Number.NaN, 'time')).toBe('--');
    expect(formatFinishedAtFull(0)).toBe('');
  });

  it('gives a full IST label for tooltips', () => {
    expect(formatFinishedAtFull(evening)).toBe('18 December 2026 at 21:14 IST');
  });
});

describe('formatFinishedAt date style', () => {
  it('always uses three-letter months', () => {
    expect(formatFinishedAt(Date.UTC(2026, 8, 19, 6, 0), 'date')).toBe('19 Sep 2026');
  });
});
