import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { computePrayerTimes, normalizeMadhab, normalizeMethod } from '../src/lib/prayer-times.js';
import { formatClock, clockToMinutes } from '../src/lib/time.js';

describe('prayer time computation', () => {
  const islamabad = computePrayerTimes({
    latitude: 33.7294,
    longitude: 73.0931,
    timeZone: 'Asia/Karachi',
    date: new Date('2026-06-21T06:00:00Z'),
    method: 'MWL',
    madhab: 'Hanafi',
  });

  it('produces ordered times for a summer day', () => {
    const order = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'] as const;
    const values = order.map((name) => islamabad.minutes[name]);
    const sorted = [...values].sort((left, right) => left - right);
    assert.deepEqual(values, sorted);
    assert.equal(islamabad.date, '2026-06-21');
    assert.equal(islamabad.timeZone, 'Asia/Karachi');
  });

  it('picks a next prayer with a positive countdown', () => {
    assert.ok(islamabad.nextPrayer, 'expected a next prayer');
    assert.ok(islamabad.nextPrayer!.minutesUntil >= 0);
    assert.equal(formatClock(islamabad.minutes.fajr), islamabad.times.fajr);
    assert.equal(clockToMinutes(islamabad.times.fajr), islamabad.minutes.fajr);
  });

  it('uses the Hanafi Asr shadow length', () => {
    const shafi = computePrayerTimes({
      latitude: 33.7294,
      longitude: 73.0931,
      timeZone: 'Asia/Karachi',
      date: new Date('2026-06-21T06:00:00Z'),
      method: 'MWL',
      madhab: 'Shafi',
    });
    assert.ok(islamabad.minutes.asr > shafi.minutes.asr, 'Hanafi Asr should be later');
  });

  it('normalizes user-supplied method and madhab labels', () => {
    assert.equal(normalizeMethod('umm al-qura'), 'Umm al-Qura');
    assert.equal(normalizeMethod('Karachi'), 'Karachi');
    assert.equal(normalizeMethod('nonsense'), 'MWL');
    assert.equal(normalizeMadhab('shafi'), 'Shafi');
    assert.equal(normalizeMadhab('Hanafi'), 'Hanafi');
    assert.equal(normalizeMadhab('nonsense'), 'Hanafi');
  });
});
