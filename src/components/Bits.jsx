// Small pieces used by both screens.

export const CATEGORIES = [
  { value: 'coffee', label: 'Coffee' },
  { value: 'restaurant', label: 'Restaurant' },
  { value: 'park', label: 'Park' },
];
export const MEASURES = [
  { value: 'minutes', label: 'Drive time' },
  { value: 'miles', label: 'Distance' },
];

export function Logo() {
  return (
    <span className="logo">
      <span className="logo-symbol" aria-hidden="true"><i /><b /></span>
      MidMeet
    </span>
  );
}

// A is a circle, B is a rounded square, so they differ by shape, not only color.
export function PersonMark({ person }) {
  return <span className={`person-mark person-${person.toLowerCase()}`} title={`Person ${person}`}>{person}</span>;
}

// One selected button in a row. className is "chips" (place type) or "toggle" (minutes/miles).
export function Choice({ options, value, onChange, disabled, className, label }) {
  return (
    <div className={className} role="group" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          className={value === o.value ? 'active' : ''}
          aria-pressed={value === o.value}
          disabled={disabled}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}