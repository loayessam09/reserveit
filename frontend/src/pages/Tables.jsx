import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useApi } from '../hooks/useApi';
import { getTables } from '../api/tables';
import { useConfig } from '../utils/useConfig';
import { plural } from '../utils/format';
import PageHeader from '../components/PageHeader';
import FilterChips from '../components/FilterChips';
import FormInput from '../components/FormInput';
import TableCard from '../components/TableCard';
import Spinner from '../components/Spinner';
import ErrorMessage from '../components/ErrorMessage';
import EmptyState from '../components/EmptyState';

const SORTS = [
  { value: 'tableNumber', label: 'Table number' },
  { value: 'seats', label: 'Seats: fewest first' },
  { value: '-seats', label: 'Seats: most first' },
];

export default function Tables() {
  const { isAdmin } = useAuth();
  const config = useConfig();
  const [section, setSection] = useState('');
  const [sort, setSort] = useState('tableNumber');

  const { data, loading, error, reload } = useApi(() => getTables({ section, sort }), [section, sort]);

  const tables = data ? data.tables : [];
  const totalSeats = tables.reduce((sum, table) => sum + table.seats, 0);

  return (
    <section className="container page">
      <PageHeader
        eyebrow="The restaurant · Floor"
        title="Tables"
        actions={
          isAdmin && (
            <Link to="/admin/tables" className="btn">
              Manage tables ↗
            </Link>
          )
        }
      >
        <p>Every table you can book. Filter by section, sort by size, then book in the section you like.</p>
      </PageHeader>

      <div className="toolbar">
        <FilterChips
          label="Section"
          options={config.data ? config.data.sections : []}
          value={section}
          onChange={setSection}
        />
        <div className="toolbar__end">
          <FormInput as="select" label="Sort by" value={sort} onChange={(e) => setSort(e.target.value)}>
            {SORTS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </FormInput>
        </div>
      </div>

      {data && (
        <p className="result-line">
          {plural(tables.length, 'table')} · {plural(totalSeats, 'seat')}
        </p>
      )}

      {loading && !data && <Spinner label="Loading tables" />}
      <ErrorMessage error={error} onRetry={reload} />

      {data && tables.length === 0 && <EmptyState title="No tables here">Try another section.</EmptyState>}

      {tables.length > 0 && (
        <div className={loading ? 'card-grid is-updating' : 'card-grid'}>
          {tables.map((table) => (
            <TableCard key={table._id} table={table}>
              {!isAdmin && (
                <Link to={`/book?section=${table.section}`} className="btn btn--small btn--block">
                  Book in {table.section} ↗
                </Link>
              )}
            </TableCard>
          ))}
        </div>
      )}
    </section>
  );
}
