import { getAvailableTables } from '../api/tables';
import { useApi } from '../hooks/useApi';
import Spinner from './Spinner';
import ErrorMessage from './ErrorMessage';
import EmptyState from './EmptyState';
import TableCard from './TableCard';

export default function FreeTables({ date, time, guests, section, selectedId, onSelect, refreshKey }) {
  const { data, loading, error, reload } = useApi(
    () => getAvailableTables({ date, time, guests, section, sort: 'seats' }),
    [date, time, guests, section, refreshKey]
  );

  if (loading && !data) return <Spinner label="Finding free tables" />;
  if (error) return <ErrorMessage error={error} onRetry={reload} />;
  if (data.count === 0) {
    return (
      <EmptyState title="No free tables">
        Nothing is free at {time}
        {section ? ` in ${section}` : ''}. Try another time{section ? ' or section' : ''}.
      </EmptyState>
    );
  }

  return (
    <div className={loading ? 'card-grid is-updating' : 'card-grid'}>
      {data.tables.map((table) => {
        const selected = table._id === selectedId;
        return (
          <TableCard key={table._id} table={table} selected={selected}>
            <button
              type="button"
              className={selected ? 'btn btn--primary btn--small btn--block' : 'btn btn--small btn--block'}
              aria-pressed={selected}
              onClick={() => onSelect(table)}
            >
              {selected ? '■ Selected' : 'Select'}
            </button>
          </TableCard>
        );
      })}
    </div>
  );
}
