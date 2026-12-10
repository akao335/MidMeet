import { test, expect, vi, afterEach } from 'vitest';
import { handleSearch } from '../server/requestHandler.js';
import { runSearch, SearchError } from '../server/searchController.js';

afterEach(() => vi.restoreAllMocks());

const A = { lat: 32.9, lng: -96.9 };
const B = { lat: 32.7, lng: -96.7 }; // ~19 miles from A
const search = { addressA: 'a', addressB: 'b', category: 'coffee', measure: 'minutes' };

const mkPlaces = (n) =>
  Array.from({ length: n }, (_, i) => ({
    id: `p${i}`, name: `P${i}`, address: `${i} St`, category: 'coffee',
    lat: 32.8 + i * 0.001, lng: -96.8,
  }));
const fig = () => ({ a: { minutes: 10, miles: 5 }, b: { minutes: 12, miles: 6 } });

function deps(over = {}) {
  const connector = {
    geocode: vi.fn(async (addr) => (addr === 'b' ? B : A)),
    findPlaces: vi.fn(async () => mkPlaces(5)),
    driveTimes: vi.fn(async (_s, places) => places.map(fig)),
    ...over.connector,
  };
  const planner = { midpoint: vi.fn(() => ({ lat: 32.8, lng: -96.8 })), ...over.planner };
  const ranker = { rankByFairness: vi.fn((p) => [...p].reverse()), ...over.ranker };
  return { connector, planner, ranker, callLimitMs: 50 };
}
const fails = async (d, s = search) => runSearch(s, d).then(() => null, (e) => e);

test('success shape and ranker ordering', async () => {
  const d = deps();
  const r = await runSearch(search, d);
  expect(r.starts).toEqual({ a: A, b: B });
  expect(r.places).toHaveLength(5);
  expect(r.places[0].id).toBe('p4'); // reversed by fake ranker
  expect(r.places[0].a).toEqual({ minutes: 10, miles: 5 });
  expect(d.ranker.rankByFairness).toHaveBeenCalledWith(expect.any(Array), 'minutes');
});

test('returns at most 10 places', async () => {
  const d = deps({ connector: { findPlaces: async () => mkPlaces(20) } });
  expect((await runSearch(search, d)).places).toHaveLength(10);
});

test('ADDRESS_NOT_FOUND for A and for B', async () => {
  const eA = await fails(deps({ connector: { geocode: async (x) => (x === 'a' ? null : B) } }));
  expect(eA).toBeInstanceOf(SearchError);
  expect([eA.code, eA.field]).toEqual(['ADDRESS_NOT_FOUND', 'A']);
  const eB = await fails(deps({ connector: { geocode: async (x) => (x === 'a' ? A : null) } }));
  expect([eB.code, eB.field]).toEqual(['ADDRESS_NOT_FOUND', 'B']);
});

test('unfinished stub (undefined) is PROVIDER_FAILURE, not not-found', async () => {
  const e = await fails(deps({ connector: { geocode: async () => undefined } }));
  expect(e.code).toBe('PROVIDER_FAILURE');
});

test('geocodes A before B, one at a time', async () => {
  const d = deps();
  await runSearch(search, d);
  expect(d.connector.geocode.mock.calls.map((c) => c[0])).toEqual(['a', 'b']);
});

test('SAME_LOCATION', async () => {
  const e = await fails(deps({ connector: { geocode: async () => A } }));
  expect(e.code).toBe('SAME_LOCATION');
});

test('radius widens by doubling, at most 3 findPlaces calls', async () => {
  const d = deps({ connector: { findPlaces: vi.fn(async () => mkPlaces(2)) } });
  const r = await runSearch(search, d);
  const radii = d.connector.findPlaces.mock.calls.map((c) => c[1]);
  expect(radii).toHaveLength(3);
  expect(radii[1]).toBeCloseTo(radii[0] * 2);
  expect(radii[2]).toBeCloseTo(radii[0] * 4);
  expect(r.places).toHaveLength(2); // 1-2 places returned as is
});

test('starting radius is 15% of distance, clamped to 1.5-12', async () => {
  const d = deps();
  await runSearch(search, d);
  const r = d.connector.findPlaces.mock.calls[0][1];
  expect(r).toBeGreaterThanOrEqual(1.5);
  expect(r).toBeLessThanOrEqual(12);
  const near = deps({ connector: { geocode: async (x) => (x === 'a' ? A : { lat: 32.9, lng: -96.89 }) } });
  await runSearch(search, near);
  expect(near.connector.findPlaces.mock.calls[0][1]).toBe(1.5);
});

test('NO_PLACES when nothing is found', async () => {
  const d = deps({ connector: { findPlaces: vi.fn(async () => []) } });
  expect((await fails(d)).code).toBe('NO_PLACES');
  expect(d.connector.findPlaces).toHaveBeenCalledTimes(3);
});

test('provider error and timeout are PROVIDER_FAILURE, no retry', async () => {
  const boom = deps({ connector: { findPlaces: vi.fn(async () => { throw new Error('x'); }) } });
  expect((await fails(boom)).code).toBe('PROVIDER_FAILURE');
  expect(boom.connector.findPlaces).toHaveBeenCalledTimes(1);
  const slow = deps({ connector: { driveTimes: vi.fn(() => new Promise(() => {})) } });
  expect((await fails(slow)).code).toBe('PROVIDER_FAILURE');
  expect(slow.connector.driveTimes).toHaveBeenCalledTimes(1);
});

test('places with missing figures are dropped; none left -> NO_PLACES', async () => {
  const some = deps({
    connector: {
      driveTimes: async (_s, ps) =>
        ps.map((_, i) => (i === 0 ? { a: { minutes: NaN, miles: 1 }, b: { minutes: 1, miles: 1 } } : i === 1 ? undefined : fig())),
    },
  });
  expect((await runSearch(search, some)).places).toHaveLength(3);
  const none = deps({ connector: { driveTimes: async (_s, ps) => ps.map(() => ({})) } });
  expect((await fails(none)).code).toBe('NO_PLACES');
});

test('at most 25 nearest places are sent to driveTimes', async () => {
  const d = deps({ connector: { findPlaces: async () => mkPlaces(40) } });
  await runSearch(search, d);
  const sent = d.connector.driveTimes.mock.calls[0][1];
  expect(sent).toHaveLength(25);
  expect(d.connector.driveTimes).toHaveBeenCalledTimes(1);
});

// --- request handler ---
const ok = { addressA: 'a', addressB: 'b' };

test('non-POST is 405', async () => {
  expect((await handleSearch('GET')).status).toBe(405);
});

test('validation: defaults, string or object body, bad input -> 400', async () => {
  const d = deps();
  expect((await handleSearch('POST', JSON.stringify(ok), d)).status).toBe(200);
  expect(d.ranker.rankByFairness).toHaveBeenCalledWith(expect.any(Array), 'minutes');
  expect(d.connector.findPlaces.mock.calls[0][2]).toBe('coffee');
  expect((await handleSearch('POST', ok, deps())).status).toBe(200);
  const bad = [
    'not json', null, {}, { ...ok, addressA: '   ' }, { ...ok, addressB: 5 },
    { ...ok, addressA: 'x'.repeat(201) }, { ...ok, category: 'bar' }, { ...ok, measure: 'km' },
  ];
  for (const b of bad) {
    const r = await handleSearch('POST', b, deps());
    expect([r.status, r.body]).toEqual([400, { code: 'BAD_REQUEST', field: null }]);
  }
  expect((await handleSearch('POST', { ...ok, addressA: 'x'.repeat(200) }, deps())).status).toBe(200);
});

test('HTTP status mapping', async () => {
  const nf = await handleSearch('POST', ok, deps({ connector: { geocode: async (x) => (x === 'a' ? A : null) } }));
  expect([nf.status, nf.body]).toEqual([422, { code: 'ADDRESS_NOT_FOUND', field: 'B' }]);
  expect((await handleSearch('POST', ok, deps({ connector: { geocode: async () => A } }))).status).toBe(422);
  expect((await handleSearch('POST', ok, deps({ connector: { findPlaces: async () => [] } }))).status).toBe(422);
  const pf = await handleSearch('POST', ok, deps({ connector: { geocode: async () => { throw new Error('x'); } } }));
  expect([pf.status, pf.body.code]).toEqual([503, 'PROVIDER_FAILURE']);
  const internal = await handleSearch('POST', ok, deps({ ranker: { rankByFairness: () => { throw new TypeError('x'); } } }));
  expect([internal.status, internal.body]).toEqual([500, { code: 'INTERNAL' }]);
});

test('console.error never receives the address', async () => {
  const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
  const secret = '123 Secret Lane';
  await handleSearch('POST', { addressA: secret, addressB: 'b' },
    deps({ ranker: { rankByFairness: () => { throw new Error(secret); } } }));
  expect(spy).toHaveBeenCalled();
  expect(JSON.stringify(spy.mock.calls)).not.toContain('Secret');
});
