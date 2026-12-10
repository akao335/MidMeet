//Holds app state, checks inputs and error handling, routs the screens
import { useState } from 'react';
import { searchPlaces } from './search.js';
import SearchForm from './components/SearchForm.jsx';
import ResultsView from './components/ResultsView.jsx';

const MIN_PLACES = 3; // fewer than this is "too few"
const EMPTY = { addressA: '', addressB: '', category: 'coffee', measure: 'minutes' };

// Addresses and results live in React state only: no localStorage, no URL 
export default function App() {
  const [page, setPage] = useState('home');
  const [form, setForm] = useState(EMPTY);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({}); // { a, b, form }
  const [notice, setNotice] = useState('');

  function setField(name, value) {
    setForm((f) => ({ ...f, [name]: value }));
    if (name === 'addressA') setErrors((e) => ({ ...e, a: undefined, form: undefined }));
    if (name === 'addressB') setErrors((e) => ({ ...e, b: undefined, form: undefined }));
  }

  // `overrides` lets the results screen change the category. The new values are
  // kept only if the search works, so a failure leaves the old results 
  async function search(overrides = {}) {
    const next = { ...form, ...overrides };
    const keep = page === 'results' ? ' Your previous results are still shown.' : '';

    const e = {};
    if (!next.addressA.trim()) e.a = 'Enter a starting point.';
    if (!next.addressB.trim()) e.b = 'Enter a starting point.';
    if (!e.a && !e.b && next.addressA.trim().toLowerCase() === next.addressB.trim().toLowerCase())
      e.form = 'Choose two different starting points.';
    setNotice('');
    setErrors(e);
    if (Object.keys(e).length) return;

    setLoading(true);
    try {
      const data = await searchPlaces({
        addressA: next.addressA.trim(),
        addressB: next.addressB.trim(),
        category: next.category,
        measure: next.measure,
      });
      if (data.places.length < MIN_PLACES) throw Object.assign(new Error('TOO_FEW'), { code: 'TOO_FEW' });
      setForm(next);
      setResult(data);
      setPage('results');
    } catch (err) {
      if (err.code === 'ADDRESS_NOT_FOUND') {
        const key = err.field === 'A' ? 'a' : err.field === 'B' ? 'b' : 'form';
        setErrors({ [key]: "We couldn't find that address. Check it and try again." });
        setPage('home');
      } else if (err.code === 'SAME_LOCATION') {
        setErrors({ form: 'Those two addresses are the same place. Check them and try again.' });
        setPage('home');
      } else if (err.code === 'NO_PLACES' || err.code === 'TOO_FEW') {
        setNotice(`Too few ${next.category} places were found near the middle to compare. Try another place type.${keep}`);
      } else {
        setNotice(`We couldn't reach the map service. Please try again. Your entries are kept.${keep}`);
      }
    } finally {
      setLoading(false);
    }
  }

  const shared = { form, setField, notice, loading, onSearch: search };

  if (page === 'results' && result) {
    return (
      <ResultsView
        key={result.places.map((p) => p.id).join()}
        {...shared}
        result={result}
        onBack={() => { setNotice(''); setPage('home'); }}
      />
    );
  }
  return <SearchForm {...shared} errors={errors} />;
}