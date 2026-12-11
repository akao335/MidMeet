// POST /api/search  (addresses go in the body, never the URL: ADR-03)
//
// Request:  { addressA, addressB, category: 'coffee'|'restaurant'|'park', measure: 'minutes'|'miles' }
// Success:  { starts: { a:{lat,lng}, b:{lat,lng} },
//             places: [{ id, name, address, category, lat, lng,
//                        a:{minutes,miles}, b:{minutes,miles} }] }
// Failure:  non-200 with { code: 'ADDRESS_NOT_FOUND', field: 'A'|'B' } | 'SAME_LOCATION'
//           | 'NO_PLACES' | 'PROVIDER_FAILURE'

// Mock data only when started with: VITE_USE_MOCK=true npm run dev
// (was the string 'true', which stayed truthy even when set to 'false')
const USE_MOCK = import.meta.env?.VITE_USE_MOCK === 'true';
const TIMEOUT_MS = 6000; 

const fail = (code, field = null) => Object.assign(new Error(code), { code, field });

export async function searchPlaces(params) {
  if (USE_MOCK) return mockSearch(params);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  let response;
  try {
    response = await fetch('/api/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
      signal: controller.signal,
    });
  } catch {
    throw fail('PROVIDER_FAILURE'); // server down, offline, or over 6 seconds
  } finally {
    clearTimeout(timer);
  }

  const data = await response.json().catch(() => null);
  if (!response.ok || !data) throw fail(data?.code ?? 'PROVIDER_FAILURE', data?.field ?? null);

  // Never show a place that is missing a travel figure.
  const places = (data.places ?? []).filter((p) =>
    [p.a?.minutes, p.a?.miles, p.b?.minutes, p.b?.miles].every(Number.isFinite),
  );
  return { starts: data.starts ?? {}, places };
}

// POST /api/suggest { text } -> [{ label, kind: 'address'|'city'|'place' }]
// Any failure resolves to [] so typing is never blocked by the dropdown.
export const SUGGEST_MIN_CHARS = 3;
export async function fetchSuggestions(text, signal) {
  const q = text.trim();
  if (q.length < SUGGEST_MIN_CHARS) return [];
  if (USE_MOCK) return mockSuggest(q);
  try {
    const response = await fetch('/api/suggest', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: q }),
      signal,
    });
    if (!response.ok) return [];
    const data = await response.json();
    return Array.isArray(data?.suggestions) ? data.suggestions : [];
  } catch (err) {
    if (err?.name === 'AbortError') throw err; // a newer keystroke replaced this one
    return [];
  }
}

const MOCK_SUGGESTIONS = [
  { label: 'Springfield, Illinois', kind: 'city' },
  { label: 'Springfield, Missouri', kind: 'city' },
  { label: 'Springfield, Massachusetts', kind: 'city' },
  { label: 'Plano, Texas', kind: 'city' },
  { label: 'Dallas, Texas', kind: 'city' },
  { label: 'Fort Worth, Texas', kind: 'city' },
  { label: '800 W Campbell Road, Richardson, Texas 75080', kind: 'address' },
];
async function mockSuggest(q) {
  await new Promise((r) => setTimeout(r, 150));
  const needle = q.toLowerCase();
  return MOCK_SUGGESTIONS.filter((s) => s.label.toLowerCase().includes(needle)).slice(0, 5);
}



// ---- sample data, used only with VITE_USE_MOCK=true ----------------------
// Address containing "nowhere" -> not found, "fail" -> provider failure,
// "empty" -> no places, identical addresses -> same location.
async function mockSearch({ addressA, addressB, category, measure }) {
  await new Promise((r) => setTimeout(r, 500));
  const a = addressA.toLowerCase();
  const b = addressB.toLowerCase();
  if (a.includes('nowhere')) throw fail('ADDRESS_NOT_FOUND', 'A');
  if (b.includes('nowhere')) throw fail('ADDRESS_NOT_FOUND', 'B');
  if (a === b) throw fail('SAME_LOCATION');
  if (a.includes('fail') || b.includes('fail')) throw fail('PROVIDER_FAILURE');
  if (a.includes('empty') || b.includes('empty')) throw fail('NO_PLACES');

  // [aMinutes, bMinutes, aMiles, bMiles, lat, lng]
  const rows = [
    [31, 32, 22.1, 21.4, 32.8, -96.82], [29, 31, 20.4, 22.1, 32.87, -96.71],
    [33, 30, 23.2, 20.5, 32.79, -96.8], [34, 30, 24.1, 20.2, 32.79, -96.83],
    [28, 36, 19.5, 25.9, 32.91, -96.77], [35, 35, 24.8, 24.9, 32.76, -96.9],
  ];
  const places = rows.map(([am, bm, ami, bmi, lat, lng], i) => ({
    id: `${category}-${i + 1}`,
    name: `Sample ${category} ${i + 1}`,
    address: `${100 + i * 10} Sample St, Dallas, TX`,
    category, lat, lng,
    a: { minutes: am, miles: ami },
    b: { minutes: bm, miles: bmi },
  }));

  // Stand-in for the server's fairness ranker: smallest shown gap first.
  const shown = (p, who) => (measure === 'minutes' ? Math.round(p[who].minutes) : Math.round(p[who].miles * 10) / 10);
  places.sort((p, q) => Math.abs(shown(p, 'a') - shown(p, 'b')) - Math.abs(shown(q, 'a') - shown(q, 'b')));

  return {
    starts: { a: { lat: 33.0198, lng: -96.6989 }, b: { lat: 32.7357, lng: -97.1081 } },
    places,
  };
}