import { describe, expect, it } from 'vitest';
import { directionsUrl } from '../src/places.js';

const destinationOf = (url) => new URL(url).searchParams.get('destination');

describe('directionsUrl (FR-09, UC-03)', () => {
  it('T-D01: destination is the selected place name and street address (UC-03 step 2)', () => {
    const url = directionsUrl({ name: 'Cafe Nova', address: '100 Main St, Plano, TX' });
    expect(destinationOf(url)).toBe('Cafe Nova, 100 Main St, Plano, TX');
  });

  it('T-D02: opens a directions app link, not a search page (UC-03 postcondition)', () => {
    const url = new URL(directionsUrl({ name: 'Cafe Nova', address: '100 Main St' }));
    expect(url.hostname).toBe('www.google.com');
    expect(url.pathname).toBe('/maps/dir/');
  });

  it('T-D03: characters like & and # in a name do not cut off the destination', () => {
    const url = directionsUrl({ name: 'Joe & Co #2', address: '5 Elm St' });
    expect(destinationOf(url)).toBe('Joe & Co #2, 5 Elm St');
  });

  it('T-D04: the link carries no start address or origin (ADR-03, QR-02)', () => {
    const url = new URL(directionsUrl({ name: 'Cafe Nova', address: '100 Main St' }));
    expect(url.searchParams.has('origin')).toBe(false);
    expect([...url.searchParams.keys()].sort()).toEqual(['api', 'destination']);
  });
});
