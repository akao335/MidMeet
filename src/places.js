// Display figures, gap and links (FR-06, FR-09). Pure functions.
// Ranking lives on the server (fairnessRanker.js).

// Whole minutes, miles to one decimal: exactly what the User sees.
export const shownFigure = (place, who, measure) =>
  measure === 'minutes' ? Math.round(place[who][measure]) : Math.round(place[who][measure] * 10) / 10;

// FR-06: gap computed from the DISPLAYED figures, so on-screen subtraction matches.
export const shownGap = (place, measure) =>
  Math.round(Math.abs(shownFigure(place, 'a', measure) - shownFigure(place, 'b', measure)) * 10) / 10;

export const formatMinutes = (p, who) => `${shownFigure(p, who, 'minutes')} min`;
export const formatMiles = (p, who) => `${shownFigure(p, who, 'miles').toFixed(1)} mi`;
export const formatGap = (p, measure) =>
  measure === 'minutes' ? `${shownGap(p, 'minutes')} min apart` : `${shownGap(p, 'miles').toFixed(1)} mi apart`;

// ADR-03: the link carries only the place, never the User's addresses.
export const directionsUrl = (p) =>
  `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${p.name}, ${p.address}`)}`;