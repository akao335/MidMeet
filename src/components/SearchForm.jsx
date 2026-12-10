//Home screen
import { Choice, CATEGORIES, MEASURES, Logo, PersonMark } from './Bits.jsx';

function AddressField({ person, value, onChange, error, disabled }) {
  return (
    <label className="address-field">
      <span className="field-title"><PersonMark person={person} /> Person {person}</span>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Enter an address, landmark or city"
        autoComplete="off"
        disabled={disabled}
        aria-invalid={Boolean(error)}
      />
      {error && <small role="alert">{error}</small>}
    </label>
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