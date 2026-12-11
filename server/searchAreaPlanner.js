// Component 2: geometry for the search area. Pure math, no network.

// The point halfway between the two starts. At city scale a plain average of
// latitude/longitude is close enough to seed the place search; the controller
// decides the radius.
export function midpoint(a, b) {
  return { lat: (a.lat + b.lat) / 2, lng: (a.lng + b.lng) / 2 };
}

// A lat/lng box roughly `radiusMiles` in each direction from `center`, used to
// build the Nominatim viewbox. One degree of latitude is ~69 miles; longitude
// degrees shrink toward the poles, so scale them by cos(latitude).
const MILES_PER_DEG_LAT = 69.0;
export function boundingBox(center, radiusMiles) {
  const dLat = radiusMiles / MILES_PER_DEG_LAT;
  const milesPerDegLng = MILES_PER_DEG_LAT * Math.max(0.01, Math.cos((center.lat * Math.PI) / 180));
  const dLng = radiusMiles / milesPerDegLng;
  return {
    minLat: center.lat - dLat,
    maxLat: center.lat + dLat,
    minLng: center.lng - dLng,
    maxLng: center.lng + dLng,
  };
}
