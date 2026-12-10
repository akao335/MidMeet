// Component 4: runs one search. Shapes the other parts must return (lat/lng everywhere):
//   geocode(address)                      -> {lat,lng} | null when not found | throws on provider failure
//   findPlaces(center, radiusMiles, cat)  -> [{id,name,address,category,lat,lng}]
//   driveTimes(starts{a,b}, places)       -> [{a:{minutes,miles}, b:{minutes,miles}}] same order as places
//   midpoint(a,b)                         -> {lat,lng}
//   rankByFairness(places, measure)       -> new array, fairest first
import * as defaultConnector from './locationConnector.js';
import * as defaultPlanner from './searchAreaPlanner.js';
import * as defaultRanker from './fairnessRanker.js';

export class SearchError extends Error {
  constructor(code, field = null) {
    super(code);
    this.name = 'SearchError';
    this.code = code;
    this.field = field;
  }
}

const SAME_LOCATION_MILES = 0.05;
const MAX_CANDIDATES = 25;
const MAX_RESULTS = 10;

const isPoint = (p) => p && Number.isFinite(p.lat) && Number.isFinite(p.lng);

function miles(p, q) {
  const rad = (d) => (d * Math.PI) / 180;
  const h =
    Math.sin(rad(q.lat - p.lat) / 2) ** 2 +
    Math.cos(rad(p.lat)) * Math.cos(rad(q.lat)) * Math.sin(rad(q.lng - p.lng) / 2) ** 2;
  return 2 * 3958.8 * Math.asin(Math.sqrt(h));
}

export async function runSearch(search, deps = {}) {
  const connector = deps.connector ?? defaultConnector;
  const planner = deps.planner ?? defaultPlanner;
  const ranker = deps.ranker ?? defaultRanker;
  const limit = deps.callLimitMs ?? 4000;

  // 4 s per provider call, no retry (ADR-04); any failure becomes PROVIDER_FAILURE.
  const call = async (fn) => {
    let timer;
    try {
      return await Promise.race([
        Promise.resolve().then(fn),
        new Promise((_, rej) => (timer = setTimeout(() => rej(new Error('timeout')), limit))),
      ]);
    } catch {
      throw new SearchError('PROVIDER_FAILURE');
    } finally {
      clearTimeout(timer);
    }
  };

  // one after the other: Nominatim allows 1 request/sec
  const locate = async (address, field) => {
    const point = await call(() => connector.geocode(address));
    if (point === null) throw new SearchError('ADDRESS_NOT_FOUND', field);
    if (!isPoint(point)) throw new SearchError('PROVIDER_FAILURE');
    return { lat: point.lat, lng: point.lng };
  };
  const a = await locate(search.addressA, 'A');
  const b = await locate(search.addressB, 'B');

  const apart = miles(a, b);
  if (apart < SAME_LOCATION_MILES) throw new SearchError('SAME_LOCATION');

  const center = planner.midpoint(a, b);
  let radius = Math.min(12, Math.max(1.5, apart * 0.15));
  let found = [];
  for (let tries = 0; tries < 3; tries++) {
    const r = radius;
    const list = await call(() => connector.findPlaces(center, r, search.category));
    if (!Array.isArray(list)) throw new SearchError('PROVIDER_FAILURE');
    found = list.filter(isPoint);
    if (found.length >= 3) break;
    radius *= 2;
  }
  if (found.length === 0) throw new SearchError('NO_PLACES');

  const nearest = found
    .map((p) => ({ p, d: miles(center, p) }))
    .sort((x, y) => x.d - y.d)
    .slice(0, MAX_CANDIDATES)
    .map((x) => x.p);

  const times = await call(() => connector.driveTimes({ a, b }, nearest));
  if (!Array.isArray(times)) throw new SearchError('PROVIDER_FAILURE');

  // ADR-04: never rank places with incomplete figures
  const complete = nearest
    .map((p, i) => ({ ...p, a: times[i]?.a, b: times[i]?.b }))
    .filter((p) => [p.a?.minutes, p.a?.miles, p.b?.minutes, p.b?.miles].every(Number.isFinite));
  if (complete.length === 0) throw new SearchError('NO_PLACES');

  const ranked = ranker.rankByFairness(complete, search.measure);
  return { starts: { a, b }, places: ranked.slice(0, MAX_RESULTS) };
}
