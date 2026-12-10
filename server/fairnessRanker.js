// Component 3: rank candidate places by fairness for the chosen measure.
// Fairness = how close A's and B's drives are. We compare the figures the User
// actually sees (whole minutes, miles to one decimal) so the on-screen order
// matches the on-screen gap (see src/places.js shownGap). Pure, no network.

// Same rounding as src/places.js shownFigure.
const shown = (value, measure) =>
  measure === 'miles' ? Math.round(value * 10) / 10 : Math.round(value);

const gap = (place, measure) =>
  Math.abs(shown(place.a[measure], measure) - shown(place.b[measure], measure));

const total = (place, measure) =>
  shown(place.a[measure], measure) + shown(place.b[measure], measure);

// Returns a NEW array, fairest first. Ties (equal gap) break toward the pair
// with the least total driving. The controller slices the top 10.
export function rankByFairness(places, measure = 'minutes') {
  const key = measure === 'miles' ? 'miles' : 'minutes';
  return [...places].sort((p, q) => {
    const byGap = gap(p, key) - gap(q, key);
    if (byGap !== 0) return byGap;
    return total(p, key) - total(q, key);
  });
}
