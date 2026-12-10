import { test, expect } from 'vitest';
import { handleSearch } from '../server/requestHandler.js';

test('GET is not allowed', async () => {
  const result = await handleSearch('GET');
  expect(result.status).toBe(405);
});

test('POST returns places', async () => {
  const result = await handleSearch('POST', '{"addressA":"a","addressB":"b"}');
  expect(result.status).toBe(200);
  expect(result.body.places.length).toBeGreaterThan(0);
});
