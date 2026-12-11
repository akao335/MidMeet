// Boundary and partition tests for rows of §4.2 that had no test.
// Every expected value comes from P2 (requirement or use-case step named in each test).
import { afterEach, describe, expect, it, vi } from 'vitest';
import { handleSearch } from '../server/requestHandler.js';
import { runSearch } from '../server/searchController.js';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.resetModules();
});

const A = { lat: 32.9, lng: -96.9 };
const B = { lat: 32.7, lng: -96.7 }; // about 19 miles apart
const search = { addressA: 'a', addressB: 'b', category: 'coffee', measure: 'minutes' };

const places = (n) =>
  Array.from({ length: n }, (_, i) => ({
    id: `p${i}`, name: `P${i}`, address: `${i} Main St`, category: 'coffee',
    lat: 32.8 + i * 0.001, lng: -96.8,
  }));

// Fake provider: no network, so results are repeatable.
function fakeDeps(found) {
  return {
    connector: {
      geocode: vi.fn(async (addr) => (addr === 'b' ? B : A)),
      findPlaces: vi.fn(async () => places(found)),
      driveTimes: vi.fn(async (_s, ps) =>
        ps.map(() => ({ a: { minutes: 10, miles: 5 }, b: { minutes: 12, miles: 6 } }))),
    },
    planner: { midpoint: () => ({ lat: 32.8, lng: -96.8 }) },
    ranker: { rankByFairness: (ps) => [...ps] },
    callLimitMs: 50,
  };
}

describe('place category (FR-05)', () => {
  it('T-B01: restaurant is accepted and is the category searched for', async () => {
    const d = fakeDeps(5);
    const r = await handleSearch('POST', { ...search, category: 'restaurant' }, d);
    expect(r.status).toBe(200);
    expect(d.connector.findPlaces.mock.calls[0][2]).toBe('restaurant');
  });

  it('T-B02: park is accepted and is the category searched for', async () => {
    const d = fakeDeps(5);
    const r = await handleSearch('POST', { ...search, category: 'park' }, d);
    expect(r.status).toBe(200);
    expect(d.connector.findPlaces.mock.calls[0][2]).toBe('park');
  });
});

describe('number of places found (FR-04, UC-01 A3)', () => {
  it('T-B03: exactly 3 places found -> no widening, all 3 returned', async () => {
    const d = fakeDeps(3);
    const r = await runSearch(search, d);
    expect(d.connector.findPlaces).toHaveBeenCalledTimes(1); // A3 widens only when fewer than 3
    expect(r.places).toHaveLength(3);
  });

  it('T-B04: exactly 10 places found -> all 10 returned', async () => {
    const r = await runSearch(search, fakeDeps(10));
    expect(r.places).toHaveLength(10);
  });

  it('T-B05: 11 places found -> only 10 returned', async () => {
    const r = await runSearch(search, fakeDeps(11));
    expect(r.places).toHaveLength(10);
  });
});

describe('mock switch (ADR-01)', () => {
  it('T-B06: VITE_USE_MOCK set to "false" -> search still goes to our server', async () => {
    vi.stubEnv('VITE_USE_MOCK', 'false');
    vi.resetModules();
    const { searchPlaces } = await import('../src/search.js');
    const fetchMock = vi.fn(async () => ({ ok: true, json: async () => ({ starts: {}, places: [] }) }));
    vi.stubGlobal('fetch', fetchMock);

    await searchPlaces(search);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe('/api/search');
  });
});
