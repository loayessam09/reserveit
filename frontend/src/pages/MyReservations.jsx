import { useState } from 'react';
import { Link } from 'react-router-dom';
import { formatDate, toDayString } from '../api/client';
import { getMyReservations, cancelReservation } from '../api/reservations';
import { useApi } from '../hooks/useApi';
import { isPast } from '../utils/dates';
import { RESERVATION_STATUSES } from '../utils/constants';
import PageHeader from '../components/PageHeader';
import FilterChips from '../components/FilterChips';
import ReservationCard from '../components/ReservationCard';
import EditReservationForm from '../components/EditReservationForm';
import Spinner from '../components/Spinner';
import ErrorMessage from '../components/ErrorMessage';
import EmptyState from '../components/EmptyState';
import Toast from '../components/Toast';

export default function MyReservations() {
  const [status, setStatus] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [toast, setToast] = useState(null);

  const { data, loading, error, reload } = useApi(() => getMyReservations({ status, sort: 'time' }), [status]);

  const list = data ? data.reservations : [];
  const isOver = (r) => isPast(toDayString(r.date), r.time);
  const upcoming = list.filter((r) => !isOver(r));
  const past = list.filter(isOver).reverse();

  async function handleCancel(r) {
    if (!window.confirm(`Cancel your booking on ${formatDate(r.date)} at ${r.time}?`)) return;

    setBusyId(r._id);
    try {
      await cancelReservation(r._id);
      setToast({ type: 'success', text: `Your booking on ${formatDate(r.date)} at ${r.time} is cancelled.` });
      reload();
    } catch (err) {
      setToast({ type: 'error', text: err.message });
    } finally {
      setBusyId(null);
    }
  }

  function handleSaved(updated) {
    setEditingId(null);
    setToast({ type: 'success', text: `Booking updated: ${formatDate(updated.date)} at ${updated.time}.` });
    reload();
  }

  function renderBooking(r) {
    const busy = busyId === r._id;
    const editing = editingId === r._id;

    return (
      <li key={r._id}>
        <ReservationCard reservation={r}>
          {r.status === 'pending' && !isOver(r) && (
            <>
              <button
                type="button"
                className="btn btn--small"
                disabled={busy}
                aria-expanded={editing}
                onClick={() => setEditingId(editing ? null : r._id)}
              >
                {editing ? 'Close' : 'Edit'}
              </button>
              <button type="button" className="btn btn--danger btn--small" disabled={busy} onClick={() => handleCancel(r)}>
                {busy ? 'Cancelling…' : 'Cancel'}
              </button>
            </>
          )}
        </ReservationCard>

        {editing && <EditReservationForm reservation={r} onSaved={handleSaved} onClose={() => setEditingId(null)} />}
      </li>
    );
  }

  return (
    <section className="container page">
      <PageHeader
        eyebrow="Customer · Bookings"
        title="My bookings"
        actions={
          <Link to="/book" className="btn btn--primary">
            ▶▶ Book a table
          </Link>
        }
      >
        <p>Pending bookings can still be edited or cancelled here. Once one is confirmed, call the restaurant to change it.</p>
      </PageHeader>

      <div className="toolbar">
        <FilterChips label="Status" options={RESERVATION_STATUSES} value={status} onChange={setStatus} />
      </div>

      {loading && !data && <Spinner label="Loading your bookings" />}
      <ErrorMessage error={error} onRetry={reload} />

      {data && list.length === 0 && (
        <EmptyState title={status ? `No ${status} bookings` : 'No bookings yet'}>
          <Link to="/book" className="link">
            Book a table ↗
          </Link>
        </EmptyState>
      )}

      {upcoming.length > 0 && (
        <>
          <h2 className="section-title">
            Upcoming <span>{upcoming.length}</span>
          </h2>
          <ul className={loading ? 'res-list is-updating' : 'res-list'}>{upcoming.map(renderBooking)}</ul>
        </>
      )}

      {past.length > 0 && (
        <>
          <h2 className="section-title">
            Past <span>{past.length}</span>
          </h2>
          <ul className={loading ? 'res-list is-updating' : 'res-list'}>{past.map(renderBooking)}</ul>
        </>
      )}

      <Toast toast={toast} onClose={setToast} />
    </section>
  );
}
