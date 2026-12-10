//Results screen
import { useState } from 'react';
import { Choice, CATEGORIES, MEASURES, Logo, PersonMark } from './Bits.jsx';
import MapView from './MapView.jsx';
import { directionsUrl, formatGap, formatMiles, formatMinutes } from '../places.js';

function PlaceCard({ place, rank, measure, active, onSelect }) {
  const category = CATEGORIES.find((c) => c.value === place.category)?.label ?? place.category;
  return (
    <article
      className={`place-card ${active ? 'selected' : ''}`}
      tabIndex={0}
      onClick={() => onSelect(place.id)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(place.id);
        }
      }}
    >
      <span className="rank">{rank}</span>
      <div className="place-info">
        <span className="place-category">{category}</span>
        <h2>{place.name}</h2>
        <p>{place.address}</p>
        <div className="drive-times">
          <span><PersonMark person="A" /><b>{formatMinutes(place, 'a')}</b> · {formatMiles(place, 'a')}</span>
          <span><PersonMark person="B" /><b>{formatMinutes(place, 'b')}</b> · {formatMiles(place, 'b')}</span>
        </div>
        {active && (
          <a href={directionsUrl(place)} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()}>
            Get directions →
          </a>
        )}
      </div>
      <span className="fairness">{formatGap(place, measure)}</span>
    </article>
  );
}

// The whole results screen: header, filters, ranked list, map 
export default function ResultsView({ form, setField, result, notice, loading, onSearch, onBack }) {
  const [selectedId, setSelectedId] = useState(result.places[0]?.id ?? null);

   // The server sends places already ranked for the chosen measure.
  const ranked = result.places;
  const measureLabel = MEASURES.find((m) => m.value === form.measure).label.toLowerCase();

  return (
    <div className="results-page">
      <header className="results-header">
        <button className="logo-button" onClick={onBack} aria-label="Back to search"><Logo /></button>
        <div className="trip-summary">
          <PersonMark person="A" /> {form.addressA} <span>to</span> <PersonMark person="B" /> {form.addressB}
        </div>
        <button className="secondary-button" onClick={onBack}>Edit trip</button>
      </header>

      <main className="results-main">
        <section className="results-list">
          <div className="results-title">
            <span className="eyebrow">Best matches</span>
            <h1>Fair places to meet</h1>
            <p>Sorted by the smallest difference in {measureLabel}.</p>
          </div>

          <div className="filters">
            <Choice className="toggle" label="Make the trips equal in" options={MEASURES} value={form.measure} onChange={(v) => onSearch({ measure: v })} disabled={loading} />            {/* A new category needs a new search; if it fails, the old results stay. */}
            <Choice className="chips" label="Place type" options={CATEGORIES} value={form.category} onChange={(v) => onSearch({ category: v })} disabled={loading} />
          </div>

          {notice && <p className="notice" role="alert">{notice}</p>}

          <div className="count">{ranked.length} places</div>
          <div className="places">
            {ranked.map((p, i) => (
              <PlaceCard key={p.id} place={p} rank={i + 1} measure={form.measure} active={selectedId === p.id} onSelect={setSelectedId} />
            ))}
          </div>
        </section>

        <aside className="map-pane">
          <MapView starts={result.starts} places={ranked} selectedId={selectedId} onSelect={setSelectedId} />
        </aside>
      </main>
    </div>
  );
}