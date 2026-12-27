export default function ErrorMessage({ error, onRetry }) {
  if (!error) return null;

  const text = typeof error === 'string' ? error : error.message;

  return (
    <div className="alert alert--error" role="alert">
      <span className="alert__icon" aria-hidden="true">
        ✕
      </span>
      <p className="alert__text">{text}</p>
      {onRetry && (
        <button type="button" className="btn btn--small" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}
