import { describe, expect, it } from 'vitest';
import { midpoint } from '../server/searchAreaPlanner.js';

// Oracle: P2 glossary, "Midpoint (geographic): the point halfway along a straight
// line between the two start locations". So the result must be the same distance
// from both starts, and halfway along the line between them.
const miles = (p, q) => {
  const rad = (d) => (d * Math.PI) / 180;
  const h =
    Math.sin(rad(q.lat - p.lat) / 2) ** 2 +
    Math.cos(rad(p.lat)) * Math.cos(rad(q.lat)) * Math.sin(rad(q.lng - p.lng) / 2) ** 2;
  return 2 * 3958.8 * Math.asin(Math.sqrt(h));
};

const plano = { lat: 33.0198, lng: -96.6989 };
const arlington = { lat: 32.7357, lng: -97.1081 };

describe('midpoint', () => {
  it('T-A01: returns a point with numeric lat and lng', () => {
    const m = midpoint(plano, arlington);
    expect(Number.isFinite(m.lat)).toBe(true);
    expect(Number.isFinite(m.lng)).toBe(true);
  });

  it('T-A02: the midpoint is the same distance from both starts (glossary: halfway)', () => {
    const m = midpoint(plano, arlington);
    expect(Math.abs(miles(m, plano) - miles(m, arlington))).toBeLessThan(0.05);
  });

  it('T-A03: the midpoint lies on the line, so the two halves add up to the whole', () => {
    const m = midpoint(plano, arlington);
    const whole = miles(plano, arlington);
    expect(miles(m, plano) + miles(m, arlington)).toBeCloseTo(whole, 1);
  });

  it('T-A04: order of the starts does not matter', () => {
    const m1 = midpoint(plano, arlington);
    const m2 = midpoint(arlington, plano);
    expect(m1.lat).toBeCloseTo(m2.lat, 6);
    expect(m1.lng).toBeCloseTo(m2.lng, 6);
  });

  it('T-A05: two identical starts give that same point', () => {
    const m = midpoint(plano, plano);
    expect(m.lat).toBeCloseTo(plano.lat, 6);
    expect(m.lng).toBeCloseTo(plano.lng, 6);
  });
});
