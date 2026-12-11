import { afterEach, describe, expect, it, vi } from 'vitest';
import { searchPlaces } from '../src/search.js';

afterEach(() => vi.unstubAllGlobals());

describe('searchPlaces mock switch', () => {
  it('T-M01: with VITE_USE_MOCK not set, a search goes to our server at /api/search (ADR-01)', async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({ starts: {}, places: [] }),
    }));
    vi.stubGlobal('fetch', fetchMock);

    await searchPlaces({ addressA: 'a', addressB: 'b', category: 'coffee', measure: 'minutes' });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe('/api/search');
  });
});
