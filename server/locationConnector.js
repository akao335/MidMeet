// Component 1: the ONLY file that talks to OpenStreetMap services.
//   geocode(address)                     -> {lat,lng} | null when not found
//   suggest(text)                        -> [{label, kind}] type-ahead matches (Photon)
//   findPlaces(center, radiusMiles, cat) -> [{id,name,address,category,lat,lng}]
//   driveTimes(starts{a,b}, places)      -> [{a:{minutes,miles}, b:{minutes,miles}}]
//
// Nominatim (geocode + place search) requires a User-Agent and allows at most
// one request per second, so those calls are serialised and spaced out here.
// OSRM (drive times) is one table call. The controller wraps every call in a
// 4 s timeout with no retry (ADR-04); any thrown error becomes PROVIDER_FAILURE.
import { boundingBox } from './searchAreaPlanner.js';

const NOMINATIM = 'https://nominatim.openstreetmap.org';
const OSRM = 'https://router.project-osrm.org';

// Nominatim's usage policy requires an identifying User-Agent.
const HEADERS = {
  'User-Agent': 'MidMeet/1.0 (CS3354 Team3 project; https://github.com/akao335/MidMeet)',
  Accept: 'application/json',
};

// Nominatim place-search keyword per category.
const CATEGORY_QUERY = { coffee: 'cafe', restaurant: 'restaurant', park: 'park' };

const METERS_PER_MILE = 1609.344;

// Serialise Nominatim requests and keep each one >= 1 s after the previous.
let nominatimQueue = Promise.resolve();
function nominatimSlot() {
  const mine = nominatimQueue;
  nominatimQueue = mine.then(() => new Promise((r) => setTimeout(r, 1000)));
  return mine;
}

async function getJson(url) {
  const res = await fetch(url, { headers: HEADERS });
  if (!res.ok) throw new Error(`http ${res.status}`);
  return res.json();
}

// address -> {lat,lng}, or null when Nominatim finds nothing. Throws on any
// network/HTTP failure so the controller can report PROVIDER_FAILURE.
export async function geocode(address) {
  await nominatimSlot();
  const params = new URLSearchParams({ q: address, format: 'jsonv2', limit: '1' });
  const rows = await getJson(`${NOMINATIM}/search?${params}`);
  if (!Array.isArray(rows) || rows.length === 0) return null;
  const { lat, lon } = rows[0];
  return { lat: Number(lat), lng: Number(lon) };
}

// Search-as-you-type suggestions. Nominatim's policy forbids autocomplete on
// its public server, so this uses Photon (also OpenStreetMap data, built for
// type-ahead). Returns up to 5 US matches as [{label, kind, detail?}], kind
// being 'address' | 'city' | 'place'; detail is a named place at an address
// (e.g. "Dallas Love Field"), shown beside the label but not put in the box.
// Throws on network/HTTP failure.
const PHOTON = 'https://photon.komoot.io/api/';
const CITY_VALUES = new Set(['city', 'town', 'village', 'hamlet']);
const MAX_SUGGESTIONS = 5;

export function suggestionLabel(p) {
  const kind = p.housenumber && p.street ? 'address'
    : (p.osm_key === 'place' && CITY_VALUES.has(p.osm_value)) || p.type === 'city' ? 'city'
    : 'place';
  const first = kind === 'address' ? `${p.housenumber} ${p.street}` : p.name || p.street;
  if (!first || !p.state) return null;
  // A town's "city" field is often its township, so cities are just "Name, State".
  if (kind === 'city') return { label: `${first}, ${p.state}`, kind };
  const parts = [first];
  if (p.city && p.city !== first) parts.push(p.city);
  parts.push(p.postcode ? `${p.state} ${p.postcode}` : p.state);
  const s = { label: parts.join(', '), kind };
  if (kind === 'address' && p.name) s.detail = p.name;
  return s;
}

export async function suggest(text, { timeoutMs = 3000 } = {}) {
  const params = new URLSearchParams({ q: text, limit: '15', lang: 'en' });
  const res = await fetch(`${PHOTON}?${params}`, { headers: HEADERS, signal: AbortSignal.timeout(timeoutMs) });
  if (!res.ok) throw new Error(`http ${res.status}`);
  const data = await res.json();
  if (!Array.isArray(data?.features)) throw new Error('unexpected photon response');

  const seen = new Set();
  const out = [];
  for (const f of data.features) {
    const p = f?.properties ?? {};
    if (p.countrycode !== 'US') continue;
    const s = suggestionLabel(p);
    if (!s || seen.has(s.label)) continue;
    seen.add(s.label);
    out.push(s);
    if (out.length === MAX_SUGGESTIONS) break;
  }
  return out;
}

// Named places of `category` inside a box ~radiusMiles around center.
export async function findPlaces(center, radiusMiles, category) {
  await nominatimSlot();
  const box = boundingBox(center, radiusMiles);
  const params = new URLSearchParams({
    q: CATEGORY_QUERY[category] ?? category,
    format: 'jsonv2',
    limit: '40',
    bounded: '1',
    // viewbox is x1,y1,x2,y2 = lng,lat of two opposite corners.
    viewbox: `${box.minLng},${box.maxLat},${box.maxLng},${box.minLat}`,
  });
  const rows = await getJson(`${NOMINATIM}/search?${params}`);
  if (!Array.isArray(rows)) throw new Error('unexpected nominatim response');
  return rows
    .map((r) => ({
      id: String(r.place_id ?? r.osm_id ?? `${r.lat},${r.lon}`),
      name: r.name || r.display_name?.split(',')[0]?.trim() || 'Unnamed place',
      address: r.display_name ?? '',
      category,
      lat: Number(r.lat),
      lng: Number(r.lon),
    }))
    .filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lng));
}

// Driving minutes + miles from each start to every place, same order as
// `places`. One OSRM table call: starts are sources, places are destinations.
export async function driveTimes(starts, places) {
  if (places.length === 0) return [];
  const coords = [
    [starts.a.lng, starts.a.lat],
    [starts.b.lng, starts.b.lat],
    ...places.map((p) => [p.lng, p.lat]),
  ]
    .map((c) => c.join(','))
    .join(';');
  const destinations = places.map((_, i) => i + 2).join(';'); // after the 2 starts
  const url =
    `${OSRM}/table/v1/driving/${coords}` +
    `?sources=0;1&destinations=${destinations}&annotations=duration,distance`;

  const data = await getJson(url);
  if (data.code !== 'Ok' || !Array.isArray(data.durations)) {
    throw new Error('unexpected osrm response');
  }
  // durations/distances are [sourceRow][destinationCol]; rows: 0 = A, 1 = B.
  const [durA = [], durB = []] = data.durations;
  const [disA = [], disB = []] = data.distances ?? [];
  const toMinutes = (s) => (Number.isFinite(s) ? s / 60 : NaN);
  const toMiles = (m) => (Number.isFinite(m) ? m / METERS_PER_MILE : NaN);

  return places.map((_, i) => ({
    a: { minutes: toMinutes(durA[i]), miles: toMiles(disA[i]) },
    b: { minutes: toMinutes(durB[i]), miles: toMiles(disB[i]) },
  }));
}
