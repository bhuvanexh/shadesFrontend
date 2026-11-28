import { describe, expect, it } from 'vitest';
import {
  bearingDeg,
  compassWord,
  nearestPeople,
  nearestPlans,
  recenterText,
  viewCenter,
} from './recenter';

const SAKET = { lng: 77.2066, lat: 28.5245 };
const CP = { lng: 77.2167, lat: 28.6315 };
const GURGAON = { lng: 77.0266, lat: 28.4595 };

describe('viewCenter / bearing', () => {
  it('finds the middle of a view, also across the antimeridian', () => {
    expect(viewCenter([77, 28, 78, 29])).toEqual({ lng: 77.5, lat: 28.5 });
    expect(viewCenter([170, 0, -170, 10]).lng).toBeCloseTo(180);
  });
  it('gives compass bearings and words', () => {
    expect(compassWord(bearingDeg(SAKET, CP))).toBe('north');
    expect(compassWord(bearingDeg(CP, SAKET))).toBe('south');
    // Gurugram is about 248° from Saket: closer to west than to south-west.
    expect(compassWord(bearingDeg(SAKET, GURGAON))).toBe('west');
    const southWest = { lng: SAKET.lng - 0.1, lat: SAKET.lat - 0.088 }; // 0.1° lng ≈ 0.088° lat here
    expect(compassWord(bearingDeg(SAKET, southWest))).toBe('south-west');
    expect(compassWord(359)).toBe('north');
    expect(compassWord(-90)).toBe('west');
  });
});

describe('nearestPeople', () => {
  const dots = [
    { id: 'a', area: 'saket', locality: 'Saket', ...SAKET },
    { id: 'b', area: 'saket', locality: 'Saket', lng: SAKET.lng + 0.002, lat: SAKET.lat },
    { id: 'c', area: 'saket', locality: 'Malviya Nagar', lng: SAKET.lng, lat: SAKET.lat + 0.002 },
    { id: 'd', area: 'cp', locality: 'Connaught Place', ...CP },
  ];
  it('picks the area group closest to where you are looking, named by its commonest locality', () => {
    const t = nearestPeople(dots, { lng: 77.2, lat: 28.5 });
    expect(t).toMatchObject({ kind: 'people', count: 3, place: 'Saket' });
    expect(t.km).toBeGreaterThan(1);
    expect(t.km).toBeLessThan(4);
    expect(nearestPeople(dots, { lng: 77.22, lat: 28.66 })).toMatchObject({
      count: 1,
      place: 'Connaught Place',
    });
  });
  it('returns null with nobody to go to', () => {
    expect(nearestPeople([], SAKET)).toBeNull();
    expect(nearestPeople([{ id: 'x', lng: NaN, lat: 1 }], SAKET)).toBeNull();
  });
});

describe('nearestPlans', () => {
  const plan = (id, p, area) => ({ id, ...p, area });
  it('frames the nearest plan and the others right next to it', () => {
    const events = [
      plan('1', { lng: 77.2, lat: 28.55 }, 'Hauz Khas'),
      plan('2', { lng: 77.201, lat: 28.551 }, 'Hauz Khas'),
      plan('3', CP, 'Connaught Place'),
    ];
    const t = nearestPlans(events, { lng: 77.19, lat: 28.5 });
    expect(t).toMatchObject({ kind: 'plans', count: 2, place: 'Hauz Khas' });
    expect(t.bounds).toEqual([
      [77.2, 28.55],
      [77.201, 28.551],
    ]);
  });
  it('returns null with no plans', () => {
    expect(nearestPlans([], SAKET)).toBeNull();
  });
});

describe('recenterText', () => {
  it('says where and how far, for people and plans', () => {
    const people = recenterText({
      kind: 'people',
      count: 14,
      place: 'Saket',
      km: 4.2,
      bearing: 45,
    });
    expect(people).toEqual({
      lead: 'Quiet here',
      what: '14 dots in Saket',
      far: '4.2 km',
      aria: 'Quiet here. Go to 14 dots in Saket, 4.2 km north-east.',
    });
    expect(
      recenterText({ kind: 'people', count: 1, place: 'Saket', km: 0.4, bearing: 0 }).what,
    ).toBe('1 dot in Saket');
    const plans = recenterText({
      kind: 'plans',
      count: 3,
      place: 'Hauz Khas',
      km: 6,
      bearing: 180,
    });
    expect(plans.what).toBe('3 in Hauz Khas');
    expect(plans.aria).toBe('No plans here. Go to 3 plans in Hauz Khas, 6.0 km south.');
    expect(recenterText({ kind: 'plans', count: 1, place: '', km: 12, bearing: 90 }).what).toBe(
      '1 plan',
    );
  });
});
