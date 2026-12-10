// Component 5: validates the request and maps results/errors to HTTP.
import { runSearch, SearchError } from './searchController.js';

const STATUS = { ADDRESS_NOT_FOUND: 422, SAME_LOCATION: 422, NO_PLACES: 422, PROVIDER_FAILURE: 503 };
const BAD = { status: 400, body: { code: 'BAD_REQUEST', field: null } };

function validate(body) {
  let raw = body;
  if (typeof raw === 'string') {
    try { raw = JSON.parse(raw); } catch { return null; }
  }
  if (!raw || typeof raw !== 'object') return null;
  const clean = (s) => (typeof s === 'string' ? s.trim() : '');
  const addressA = clean(raw.addressA);
  const addressB = clean(raw.addressB);
  const category = raw.category ?? 'coffee';
  const measure = raw.measure ?? 'minutes';
  if (!addressA || !addressB || addressA.length > 200 || addressB.length > 200) return null;
  if (!['coffee', 'restaurant', 'park'].includes(category)) return null;
  if (!['minutes', 'miles'].includes(measure)) return null;
  return { addressA, addressB, category, measure };
}

export async function handleSearch(method, body, deps) {
  if (method !== 'POST') return { status: 405, body: { code: 'METHOD_NOT_ALLOWED', field: null } };
  const search = validate(body);
  if (!search) return BAD;
  try {
    return { status: 200, body: await runSearch(search, deps) };
  } catch (err) {
    if (err instanceof SearchError) {
      return { status: STATUS[err.code] ?? 500, body: { code: err.code, field: err.field } };
    }
    console.error('search failed:', err?.name); // never the body or an address (ADR-03)
    return { status: 500, body: { code: 'INTERNAL' } };
  }
}
