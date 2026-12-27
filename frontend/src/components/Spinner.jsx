export default function Spinner({ label = 'Loading' }) {
  return (
    <div className="spinner" role="status">
      <span className="spinner__cells" aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
      </span>
      <span>{label}…</span>
    </div>
  );
}
