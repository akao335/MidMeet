import { useState } from 'react';
import SearchForm from './components/SearchForm.jsx';
import ResultsView from './components/ResultsView.jsx';
import MapView from './components/MapView.jsx';

export default function App() {
  const [result, setResult] = useState(null);

  async function search(entries) {
    const res = await fetch('/api/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(entries),
    });
    setResult(await res.json());
  }

  return (
    <div>
      <h1>MidMeet</h1>
      <SearchForm onSearch={search} />
      {result && <ResultsView result={result} />}
      {result && <MapView result={result} />}
    </div>
  );
}
