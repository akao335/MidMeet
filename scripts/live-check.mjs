// Live check for QR-01 (time per search) and QR-04 (top gap <= 20% of the longer drive).
// Runs 20 DFW city pairs through the running dev server, one after another.
//
// Usage: in one terminal `npm run dev`; in another `node scripts/live-check.mjs`
// Results are printed and saved to live-check-results.txt.
// Uses city names only (no personal addresses). Needs internet (OpenStreetMap).
import { writeFileSync } from 'node:fs';

const API = process.env.API ?? 'http://localhost:5173/api/search';
const PAIRS = [
  ['Plano, TX', 'Frisco, TX'],
  ['Richardson, TX', 'Garland, TX'],
  ['Dallas, TX', 'Fort Worth, TX'],
  ['Arlington, TX', 'Irving, TX'],
  ['McKinney, TX', 'Allen, TX'],
  ['Denton, TX', 'Lewisville, TX'],
  ['Mesquite, TX', 'Rowlett, TX'],
  ['Grapevine, TX', 'Coppell, TX'],
  ['Carrollton, TX', 'Addison, TX'],
  ['Southlake, TX', 'Keller, TX'],
  ['Mansfield, TX', 'Cedar Hill, TX'],
  ['Grand Prairie, TX', 'Duncanville, TX'],
  ['Wylie, TX', 'Rockwall, TX'],
  ['Flower Mound, TX', 'Euless, TX'],
  ['Prosper, TX', 'Little Elm, TX'],
  ['Bedford, TX', 'Hurst, TX'],
  ['DeSoto, TX', 'Lancaster, TX'],
  ['Frisco, TX', 'Fort Worth, TX'],
  ['McKinney, TX', 'Arlington, TX'],
  ['Denton, TX', 'Dallas, TX'],
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const rows = [];

for (const [i, [addressA, addressB]] of PAIRS.entries()) {
  const t0 = performance.now();
  let status = 0;
  let body = null;
  try {
    const res = await fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ addressA, addressB, category: 'coffee', measure: 'minutes' }),
    });
    status = res.status;
    body = await res.json().catch(() => null);
  } catch (e) {
    body = { code: `NETWORK (${e.message})` };
  }
  const ms = Math.round(performance.now() - t0);

  const top = body?.places?.[0];
  let gap = null, longer = null, pct = null;
  if (top) {
    gap = Math.abs(top.a.minutes - top.b.minutes);
    longer = Math.max(top.a.minutes, top.b.minutes);
    pct = longer > 0 ? (gap / longer) * 100 : 0;
  }
  rows.push({
    n: i + 1, pair: `${addressA} / ${addressB}`, status, ms,
    places: body?.places?.length ?? 0, code: body?.code ?? '',
    gap, longer, pct, qr04: pct === null ? null : pct <= 20,
  });
  const r = rows.at(-1);
  console.log(
    `${String(r.n).padStart(2)}  ${r.pair.padEnd(36)} ${String(r.status).padEnd(4)}` +
    `${String(r.ms).padStart(6)} ms  places ${String(r.places).padStart(2)}  ` +
    (pct === null ? `no result ${r.code}` :
      `top gap ${gap.toFixed(1)} of ${longer.toFixed(1)} min = ${pct.toFixed(0)}%  ${r.qr04 ? 'QR-04 ok' : 'QR-04 FAIL'}`),
  );
  await sleep(1500); // stay well inside Nominatim's 1 request/second policy
}

const times = rows.map((r) => r.ms).sort((a, b) => a - b);
const p95 = times[Math.ceil(0.95 * times.length) - 1];
const within5 = rows.filter((r) => r.status === 200 && r.ms <= 5000).length;
const ok = rows.filter((r) => r.status === 200).length;
const qr04ok = rows.filter((r) => r.qr04 === true).length;
const summary = [
  '',
  `Run at ${new Date().toISOString()} against ${API}`,
  `Searches: ${rows.length}, returned results (200): ${ok}`,
  `QR-01: ${within5} of ${rows.length} returned results within 5 s; median ${times[Math.floor(times.length / 2)]} ms; 95th percentile ${p95} ms`,
  `QR-04: ${qr04ok} of ${rows.length} pairs had a top gap within 20% of the longer drive (target: at least 18 of 20)`,
];
console.log(summary.join('\n'));

const lines = rows.map((r) =>
  [r.n, r.pair, r.status, r.ms, r.places, r.code,
    r.gap?.toFixed(1) ?? '', r.longer?.toFixed(1) ?? '', r.pct?.toFixed(0) ?? '',
    r.qr04 === null ? '' : r.qr04 ? 'ok' : 'FAIL'].join('\t'));
writeFileSync('live-check-results.txt',
  ['#\tpair\tstatus\tms\tplaces\tcode\ttop gap min\tlonger min\tgap %\tQR-04', ...lines, ...summary].join('\n') + '\n');
console.log('\nSaved to live-check-results.txt');
