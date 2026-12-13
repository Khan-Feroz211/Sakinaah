import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { hijriMonthStart, hijriParts, ramadanInfo } from '../src/lib/hijri.js';

describe('Umm al-Qura Hijri calendar', () => {
  it('reports Ramadan 1448 as upcoming in December 2026', () => {
    const info = ramadanInfo(new Date('2026-12-13T12:00:00Z'), 'Asia/Karachi');
    assert.equal(info.seasonYear, 1448);
    assert.equal(info.status, 'before');
    assert.equal(info.day, null);
    assert.equal(info.startDate, '2027-02-08');
    assert.equal(info.endDate, '2027-03-09');
    assert.equal(info.daysUntilStart, 57);
    assert.match(info.hijriDate, /1448 AH$/);
  });

  it('counts Ramadan days while the month is active', () => {
    const info = ramadanInfo(new Date('2027-03-01T12:00:00Z'), 'Asia/Karachi');
    assert.equal(info.status, 'during');
    assert.equal(info.day, 22);
    assert.equal(info.daysUntilStart, 0);
    assert.equal(info.daysRemaining, 8);
  });

  it('resolves month starts consistently for a western time zone', () => {
    const start = hijriMonthStart(1448, 9, 'America/Los_Angeles');
    assert.equal(start, '2027-02-08');
    const parts = hijriParts(new Date(`${start}T20:00:00Z`), 'America/Los_Angeles');
    assert.deepEqual({ year: parts.year, month: parts.month, day: parts.day }, { year: 1448, month: 9, day: 1 });
  });
});
