// TODO: show minutes, miles and the gap
export default function ResultsView({ result }) {
  return (
    <ol>
      {result.places.map((p) => (
        <li key={p.name}>
          {p.name} - {p.address}
        </li>
      ))}
    </ol>
  );
}
