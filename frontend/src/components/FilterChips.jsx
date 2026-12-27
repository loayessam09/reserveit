export default function FilterChips({ label, options, value, onChange, allLabel = 'All' }) {
  const choices = ['', ...options];

  return (
    <div className="chips" role="group" aria-label={label}>
      {choices.map((option) => (
        <button
          key={option || 'all'}
          type="button"
          className="chip"
          aria-pressed={value === option}
          onClick={() => onChange(option)}
        >
          {option || allLabel}
        </button>
      ))}
    </div>
  );
}
