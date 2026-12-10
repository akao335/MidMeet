import { useState } from 'react';

export default function SearchForm({ onSearch }) {
  const [addressA, setAddressA] = useState('');
  const [addressB, setAddressB] = useState('');
  const [category, setCategory] = useState('coffee');

  function submit(e) {
    e.preventDefault();
    onSearch({ addressA, addressB, category, measure: 'minutes' });
  }

  return (
    <form onSubmit={submit}>
      <input placeholder="Person A address" value={addressA} onChange={(e) => setAddressA(e.target.value)} />
      <input placeholder="Person B address" value={addressB} onChange={(e) => setAddressB(e.target.value)} />
      <select value={category} onChange={(e) => setCategory(e.target.value)}>
        <option value="coffee">Coffee</option>
        <option value="restaurant">Restaurant</option>
        <option value="park">Park</option>
      </select>
      <button>Search</button>
    </form>
  );
}
