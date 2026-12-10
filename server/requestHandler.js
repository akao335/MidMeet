import { runSearch } from './searchController.js';

export async function handleSearch(method, body) {
  if (method !== 'POST') return { status: 405, body: { error: 'use POST' } };
  try {
    const search = typeof body === 'string' ? JSON.parse(body) : body;
    return { status: 200, body: await runSearch(search) };
  } catch {
    return { status: 400, body: { error: 'bad request' } };
  }
}
