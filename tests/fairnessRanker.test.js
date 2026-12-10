import { describe, expect, it } from 'vitest';
import { rankByFairness } from '../server/fairnessRanker.js';

// Place with A's and B's drive figures. Values are made up for the test;
// expected orders come from the requirements, not from running the code.
const place = (id, aMin, bMin, aMi, bMi) => ({
  id,
  a: { minutes: aMin, miles: aMi },
  b: { minutes: bMin, miles: bMi },
});

// Minutes gaps: X=2, Y=10, Z=5.  Miles gaps: X=8, Y=1, Z=4.
// The two measures give opposite orders, so a ranker that ignores the
// measure cannot pass both T-R01 and T-R02.
const X = place('X', 20, 22, 10, 18);
const Y = place('Y', 15, 25, 12, 13);
const Z = place('Z', 30, 25, 9, 13);
const ids = (list) => list.map((p) => p.id);

describe('rankByFairness', () => {
  it('T-R01: minutes selected -> sorted by ascending minute gap (FR-03)', () => {
    expect(ids(rankByFairness([Y, Z, X], 'minutes'))).toEqual(['X', 'Z', 'Y']);
  });

  it('T-R02: miles selected -> sorted by ascending mile gap (FR-03)', () => {
    expect(ids(rankByFairness([X, Z, Y], 'miles'))).toEqual(['Y', 'Z', 'X']);
  });

  it('T-R03: gap is the absolute difference, so it does not matter who drives longer (FR-06, glossary "fairness gap")', () => {
    const aLonger = place('aLonger', 26, 20, 5, 5); // gap 6
    const bLonger = place('bLonger', 20, 23, 5, 5); // gap 3
    expect(ids(rankByFairness([aLonger, bLonger], 'minutes'))).toEqual(['bLonger', 'aLonger']);
  });

  it('T-R04: a place with a zero gap ranks first (FR-03 ascending gap)', () => {
    const even = place('even', 18, 18, 9, 9);
    expect(rankByFairness([Y, Z, even, X], 'minutes')[0].id).toBe('even');
  });

  it('T-R05: every input place comes back exactly once (UC-01 step: system lists the candidate places)', () => {
    const out = rankByFairness([X, Y, Z], 'minutes');
    expect(out).toHaveLength(3);
    expect(new Set(ids(out))).toEqual(new Set(['X', 'Y', 'Z']));
  });

  it('T-R06: single place and empty list do not crash', () => {
    expect(ids(rankByFairness([X], 'minutes'))).toEqual(['X']);
    expect(rankByFairness([], 'minutes')).toEqual([]);
  });

  // Tie-break (equal gap -> less total driving first) is the team's plan from the
  // group chat, not a P2 requirement, so it has no acceptable oracle source.
  // Listed as NONE in §4.2 instead of being tested here.
});
