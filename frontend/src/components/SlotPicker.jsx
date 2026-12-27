import { getSlots } from '../api/tables';
import { useApi } from '../hooks/useApi';
import { isPast } from '../utils/dates';
import Spinner from './Spinner';
import ErrorMessage from './ErrorMessage';

export default function SlotPicker({ date, guests, value, onChange, refreshKey }) {
  const { data, loading, error, reload } = useApi(
    () => getSlots({ date, guests }),
    [date, guests, refreshKey]
  );

  if (loading && !data) return <Spinner label="Checking free tables" />;
  if (error) return <ErrorMessage error={error} onRetry={reload} />;

  return (
    <div className={loading ? 'slots is-updating' : 'slots'} role="group" aria-label="Time slots">
      {data.slots.map((slot) => {
        const passed = isPast(date, slot.time);
        const full = slot.freeTables === 0;
        const selected = value === slot.time;

        let info = `${slot.freeTables} free`;
        if (full) info = 'Full';
        if (passed) info = 'Passed';

        return (
          <button
            key={slot.time}
            type="button"
            className={selected ? 'slot is-selected' : 'slot'}
            aria-pressed={selected}
            disabled={passed || full}
            onClick={() => onChange(slot.time)}
          >
            <span className="pixel slot__time">{slot.time}</span>
            <span className="slot__info">{info}</span>
          </button>
        );
      })}
    </div>
  );
}
