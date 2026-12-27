import { useState } from 'react';
import { Link } from 'react-router-dom';
import { getTables, createTable, updateTable, deleteTable } from '../api/tables';
import { useApi } from '../hooks/useApi';
import { useConfig } from '../utils/useConfig';
import { tableCode, plural } from '../utils/format';
import PageHeader from '../components/PageHeader';
import TableCard from '../components/TableCard';
import TableForm from '../components/TableForm';
import Stat from '../components/Stat';
import Spinner from '../components/Spinner';
import ErrorMessage from '../components/ErrorMessage';
import EmptyState from '../components/EmptyState';
import Toast from '../components/Toast';

export default function ManageTables() {
  const config = useConfig();
  const sections = config.data ? config.data.sections : [];

  const { data, loading, error, reload } = useApi(() => getTables({ includeInactive: true, sort: 'tableNumber' }), []);

  const [editingId, setEditingId] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [blocked, setBlocked] = useState(null);
  const [toast, setToast] = useState(null);

  const tables = data ? data.tables : [];
  const activeTables = tables.filter((t) => t.isActive);
  const activeSeats = activeTables.reduce((sum, t) => sum + t.seats, 0);

  async function addTable(values) {
    const { table } = await createTable(values);
    setToast({ type: 'success', text: `Table ${table.tableNumber} added.` });
    reload();
  }

  async function saveTable(id, values) {
    const { table } = await updateTable(id, values);
    setEditingId(null);
    setToast({ type: 'success', text: `Table ${table.tableNumber} saved.` });
    reload();
  }

  async function toggleTable(table) {
    setBusyId(table._id);
    setBlocked(null);
    try {
      await updateTable(table._id, { isActive: !table.isActive });
      setToast({ type: 'success', text: `Table ${table.tableNumber} is now ${table.isActive ? 'off' : 'on'}.` });
      reload();
    } catch (err) {
      setToast({ type: 'error', text: err.message });
    } finally {
      setBusyId(null);
    }
  }

  async function removeTable(table) {
    if (!window.confirm(`Delete table ${table.tableNumber}? This cannot be undone.`)) return;

    setBusyId(table._id);
    setBlocked(null);
    try {
      const result = await deleteTable(table._id);
      const removed = result.removedReservations
        ? ` ${plural(result.removedReservations, 'old booking')} removed with it.`
        : '';
      setToast({ type: 'success', text: `Table ${table.tableNumber} deleted.${removed}` });
      reload();
    } catch (err) {
      if (err.status === 409) setBlocked({ id: table._id, message: err.message });
      else setToast({ type: 'error', text: err.message });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="container page">
      <PageHeader
        eyebrow="Admin · Floor plan"
        title="Manage tables"
        actions={
          <Link to="/admin" className="btn">
            Bookings ↗
          </Link>
        }
      >
        <p>Add tables, change their size or section, and turn them off when they can't be used. Tables that are off can't be booked.</p>
      </PageHeader>

      {data && (
        <div className="cells">
          <Stat value={tables.length} label="Tables" />
          <Stat value={activeTables.length} label="Open for booking" accent />
          <Stat value={tables.length - activeTables.length} label="Turned off" />
          <Stat value={activeSeats} label="Seats open" />
        </div>
      )}

      <div className="manage">
        <aside className="panel manage__aside">
          <p className="eyebrow">＋ Add a table</p>
          <TableForm sections={sections} onSubmit={addTable} submitLabel="▶ Add table" />
        </aside>

        <div className="manage__list">
          {loading && !data && <Spinner label="Loading tables" />}
          <ErrorMessage error={error} onRetry={reload} />
          {data && tables.length === 0 && <EmptyState title="No tables yet">Add the first one with the form.</EmptyState>}

          <div className={loading ? 'card-grid is-updating' : 'card-grid'}>
            {tables.map((table) => {
              if (editingId === table._id) {
                return (
                  <div key={table._id} className="panel table-edit">
                    <p className="eyebrow">Edit table {tableCode(table.tableNumber)}</p>
                    <TableForm
                      table={table}
                      sections={sections}
                      onSubmit={(values) => saveTable(table._id, values)}
                      onCancel={() => setEditingId(null)}
                      submitLabel="▶ Save table"
                    />
                  </div>
                );
              }

              const busy = busyId === table._id;
              return (
                <TableCard key={table._id} table={table}>
                  <div className="btn-row">
                    <button
                      type="button"
                      className="btn btn--small"
                      disabled={busy}
                      onClick={() => {
                        setBlocked(null);
                        setEditingId(table._id);
                      }}
                    >
                      Edit
                    </button>
                    <button type="button" className="btn btn--small" disabled={busy} onClick={() => toggleTable(table)}>
                      {table.isActive ? 'Turn off' : 'Turn on'}
                    </button>
                    <button type="button" className="btn btn--danger btn--small" disabled={busy} onClick={() => removeTable(table)}>
                      Delete
                    </button>
                  </div>

                  {blocked?.id === table._id && (
                    <>
                      <ErrorMessage error={blocked.message} />
                      {table.isActive && (
                        <button type="button" className="btn btn--small btn--block" onClick={() => toggleTable(table)}>
                          Turn it off instead
                        </button>
                      )}
                    </>
                  )}
                </TableCard>
              );
            })}
          </div>
        </div>
      </div>

      <Toast toast={toast} onClose={setToast} />
    </section>
  );
}
