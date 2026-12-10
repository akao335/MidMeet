import { describe, expect, it } from 'vitest';
import { shownGap } from '../src/places.js';

const p = (aMin, bMin, aMi = 10, bMi = 10) => ({
  a: { minutes: aMin, miles: aMi },
  b: { minutes: bMin, miles: bMi },
});

describe('shownGap (FR-06)', () => {
  it('computes the gap from the displayed (rounded) values', () => {
    // 20.4 -> 20 and 20.6 -> 21 are shown, so the shown gap is 1, not 0.2
    expect(shownGap(p(20.4, 20.6), 'minutes')).toBe(1);
  });

  it('rounds miles to one decimal before subtracting', () => {
    // 10.04 -> 10.0 and 10.26 -> 10.3, so the shown gap is 0.3
    expect(shownGap(p(0, 0, 10.04, 10.26), 'miles')).toBe(0.3);
  });
});