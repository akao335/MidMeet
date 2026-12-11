import { test, expect, vi, afterEach } from 'vitest';
import { suggest, suggestionLabel } from '../server/locationConnector.js';
import { handleSuggest } from '../server/requestHandler.js';

afterEach(() => vi.restoreAllMocks());

const feature = (properties) => ({ type: 'Feature', properties, geometry: { type: 'Point', coordinates: [0, 0] } });
const city = (name, state, countrycode = 'US') =>
  feature({ type: 'city', osm_key: 'place', osm_value: 'city', name, city: name, state, countrycode });

function mockPhoton(features, ok = true) {
  return vi.spyOn(globalThis, 'fetch').mockResolvedValue({
    ok,
    status: ok ? 200 : 500,
    json: async () => ({ type: 'FeatureCollection', features }),
  });
}

test('a city shows its state, so same-named cities can be told apart', () => {
  expect(suggestionLabel({ type: 'city', name: 'Springfield', state: 'Illinois' }))
    .toEqual({ label: 'Springfield, Illinois', kind: 'city' });
});

test('a street address shows number, street, city, state and ZIP', () => {
  expect(suggestionLabel({
    type: 'house', housenumber: '2800', street: 'Waterview Parkway', name: 'Leasing Office',
    city: 'Richardson', state: 'Texas', postcode: '75080',
  })).toEqual({ label: '2800 Waterview Parkway, Richardson, Texas 75080', kind: 'address', detail: 'Leasing Office' });
});

test("a town's township is left out of its label", () => {
  expect(suggestionLabel({ type: 'house', osm_key: 'place', osm_value: 'town', name: 'Plano', city: 'Johns Township', state: 'Iowa' }))
    .toEqual({ label: 'Plano, Iowa', kind: 'city' });
});

test('a result with no state is dropped', () => {
  expect(suggestionLabel({ type: 'city', name: 'Somewhere' })).toBeNull();
});

test('suggest keeps US results only, removes duplicates, and returns at most 5', async () => {
  mockPhoton([
    city('Springfield', 'Illinois'),
    city('Springfield', 'Illinois'), // duplicate
    city('Springfield', 'Ontario', 'CA'), // not US
    city('Springfield', 'Missouri'),
    city('Springfield', 'Massachusetts'),
    city('Springfield', 'Ohio'),
    city('Springfield', 'Oregon'),
    city('Springfield', 'Virginia'),
  ]);
  const out = await suggest('Springfield');
  expect(out.map((s) => s.label)).toEqual([
    'Springfield, Illinois', 'Springfield, Missouri', 'Springfield, Massachusetts',
    'Springfield, Ohio', 'Springfield, Oregon',
  ]);
});

test('suggest throws when the provider fails', async () => {
  mockPhoton([], false);
  await expect(suggest('Plano')).rejects.toThrow();
});

test('handleSuggest: POST only, text must be a string of at most 200 chars', async () => {
  const connector = { suggest: vi.fn(async () => []) };
  expect((await handleSuggest('GET', {}, { connector })).status).toBe(405);
  expect((await handleSuggest('POST', '{bad json', { connector })).status).toBe(400);
  expect((await handleSuggest('POST', { text: 'x'.repeat(201) }, { connector })).status).toBe(400);
});

test('handleSuggest skips the provider for fewer than 3 characters', async () => {
  const connector = { suggest: vi.fn(async () => [{ label: 'x', kind: 'city' }]) };
  const r = await handleSuggest('POST', { text: ' pl ' }, { connector });
  expect(r).toEqual({ status: 200, body: { suggestions: [] } });
  expect(connector.suggest).not.toHaveBeenCalled();
});

test('handleSuggest returns suggestions, and 503 when the provider fails', async () => {
  const list = [{ label: 'Plano, Texas', kind: 'city' }];
  const ok = await handleSuggest('POST', JSON.stringify({ text: 'Plano' }), { connector: { suggest: async () => list } });
  expect(ok).toEqual({ status: 200, body: { suggestions: list } });

  vi.spyOn(console, 'error').mockImplementation(() => {});
  const bad = await handleSuggest('POST', { text: 'Plano' }, { connector: { suggest: async () => { throw new Error('x'); } } });
  expect(bad.status).toBe(503);
  expect(bad.body.code).toBe('PROVIDER_FAILURE');
});
