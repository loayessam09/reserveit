export default function Stat({ value, label, accent = false }) {
  return (
    <div className="cell">
      <p className={accent ? 'pixel stat__value stat__value--accent' : 'pixel stat__value'}>
        {String(value).padStart(2, '0')}
      </p>
      <p className="stat__label">{label}</p>
    </div>
  );
}
