//Home screen
import { useEffect, useId, useState } from 'react';
import { Choice, CATEGORIES, MEASURES, Logo, PersonMark } from './Bits.jsx';
import { fetchSuggestions, SUGGEST_MIN_CHARS } from '../search.js';

const KIND_LABEL = { city: 'City', address: 'Address', place: 'Place' };
const DEBOUNCE_MS = 300;

// Text box with a type-ahead dropdown of real US places. Picking one fills the
// box and marks it verified; free text still works and is checked on search.
function AddressField({ person, value, onChange, error, disabled }) {
  const id = useId();
  const listId = `${id}-list`;
  const [suggestions, setSuggestions] = useState([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [picked, setPicked] = useState('');
  const verified = picked !== '' && value === picked;

  useEffect(() => {
    if (value.trim().length < SUGGEST_MIN_CHARS || value === picked) {
      setSuggestions([]);
      return undefined;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => {
      fetchSuggestions(value, controller.signal)
        .then((list) => { setSuggestions(list); setActive(-1); })
        .catch(() => {}); // aborted: a newer keystroke took over
    }, DEBOUNCE_MS);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [value, picked]);

  const showList = open && !disabled && suggestions.length > 0;

  function pick(s) {
    setPicked(s.label);
    onChange(s.label);
    setSuggestions([]);
    setOpen(false);
  }

  function onKeyDown(e) {
    if (!showList) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((i) => (i + 1) % suggestions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((i) => (i <= 0 ? suggestions.length - 1 : i - 1));
    } else if (e.key === 'Enter' && active >= 0) {
      e.preventDefault(); // choose the suggestion instead of submitting the form
      pick(suggestions[active]);
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  }

  return (
    <div className="address-field">
      <label className="field-title" htmlFor={id}><PersonMark person={person} /> Person {person}</label>
      <div className="address-box">
        <input
          id={id}
          value={value}
          onChange={(e) => { onChange(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          onKeyDown={onKeyDown}
          placeholder="Enter an address, landmark or city"
          autoComplete="off"
          disabled={disabled}
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={showList}
          aria-controls={listId}
          aria-activedescendant={showList && active >= 0 ? `${listId}-${active}` : undefined}
          aria-invalid={Boolean(error)}
          className={verified ? 'verified' : ''}
        />
        {verified && <span className="verified-mark" title="Matched a real place">✓</span>}
        <ul id={listId} role="listbox" className="suggestions" hidden={!showList} aria-label={`Suggestions for Person ${person}`}>
          {suggestions.map((s, i) => (
            <li
              key={s.label}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              className={i === active ? 'active' : ''}
              onMouseDown={(e) => e.preventDefault()} // keep focus so blur doesn't close first
              onMouseEnter={() => setActive(i)}
              onClick={() => pick(s)}
            >
              <span className="suggestion-text">
                {s.detail && <b>{s.detail}</b>}
                <span className="suggestion-label">{s.label}</span>
              </span>
              <span className="suggestion-kind">{KIND_LABEL[s.kind] ?? 'Place'}</span>
            </li>
          ))}
        </ul>
      </div>
      {verified && <small className="verified-note">Matched a real place</small>}
      {error && <small role="alert">{error}</small>}
    </div>
  );
}

// The whole home screen: header, intro, and the search card 
export default function SearchForm({ form, setField, errors, notice, loading, onSearch }) {
  return (
    <div className="home">
      <header className="site-header">
        <Logo />
        <span>Two people. One fair place.</span>
      </header>

      <main className="home-main">
        <section className="intro">
          <span className="eyebrow">A fair place to meet</span>
          <h1>Meet in the middle,<br />without the guesswork.</h1>
          <p>Enter two starting points and we’ll find places with similar drive times for both people.</p>
        </section>

        <form
          className="search-card"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            onSearch();
          }}
        >
          <h2>Where are you starting?</h2>
          <div className="address-grid">
            <AddressField person="A" value={form.addressA} onChange={(v) => setField('addressA', v)} error={errors.a} disabled={loading} />
            <AddressField person="B" value={form.addressB} onChange={(v) => setField('addressB', v)} error={errors.b} disabled={loading} />
          </div>
          {errors.form && <p className="form-error" role="alert">{errors.form}</p>}

          <div className="options">
            <div>
              <span className="option-label">Place type</span>
              <Choice className="chips" label="Place type" options={CATEGORIES} value={form.category} onChange={(v) => setField('category', v)} disabled={loading} />
            </div>
            <div>
              <span className="option-label">Make the trips equal in</span>
              <Choice className="toggle" label="Make the trips equal in" options={MEASURES} value={form.measure} onChange={(v) => setField('measure', v)} disabled={loading} />
            </div>
          </div>

          {notice && <p className="notice" role="alert">{notice}</p>}

          <button className="primary-button" type="submit" disabled={loading}>
            {loading ? 'Searching…' : <>Find a fair place <span>→</span></>}
          </button>
          <p className="privacy">No account needed. Your addresses aren’t saved.</p>
        </form>
      </main>

      <section className="simple-steps">
        <p><b>1</b> Add two locations</p><span>→</span>
        <p><b>2</b> Compare drive times</p><span>→</span>
        <p><b>3</b> Pick a place</p>
      </section>
    </div>
  );
}