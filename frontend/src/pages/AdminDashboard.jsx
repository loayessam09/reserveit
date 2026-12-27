import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { formatDate } from '../api/client';
import { getAllReservations, setReservationStatus } from '../api/reservations';
import { useApi } from '../hooks/useApi';
import { useConfig } from '../utils/useConfig';
import { RESERVATION_STATUSES } from '../utils/constants';
import { label } from '../utils/format';
import PageHeader from '../components/PageHeader';
import FormInput from '../components/FormInput';
import ReservationCard from '../components/ReservationCard';
import Stat from '../components/Stat';
import Spinner from '../components/Spinner';
import ErrorMessage from '../components/ErrorMessage';
import EmptyState from '../components/EmptyState';
import Toast from '../components/Toast';

const NO_FILTERS = { date: '', time: '', status: '', section: '', search: '', sort: 'time' };

const SORTS = [
  { value: 'time', label: 'Soonest visit' },
  { value: '-time', label: 'Latest visit' },
  { value: '-created', label: 'Newest booking' },
  { value: 'created', label: 'Oldest booking' },
];

const QUESTIONS = { rejected: 'Reject', cancelled: 'Cancel' };

export default function AdminDashboard() {
  const config = useConfig();
  const [filters, setFilters] = useState(NO_FILTERS);
  const [searchText, setSearchText] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [toast, setToast] = useState(null);

  const { data, loading, error, reload } = useApi(() => getAllReservations(filters), [filters]);

  useEffect(() => {
    const timer = setTimeout(() => {
      const search = searchText.trim();
      setFilters((old) => (old.search === search ? old : { ...old, search }));
    }, 400);
    return () => clearTimeout(timer);
  }, [searchText]);

  function handleFilter(e) {
    setFilters({ ...filters, [e.target.name]: e.target.value });
  }

  function resetFilters() {
    setFilters(NO_FILTERS);
    setSearchText('');
  }

  async function changeStatus(r, status) {
    const who = r.customer ? r.customer.name : 'this customer';
    const when = `${formatDate(r.date)} at ${r.time}`;
    if (QUESTIONS[status] && !window.confirm(`${QUESTIONS[status]} the booking of ${who} on ${when}?`)) return;

    setBusyId(r._id);
    try {
      await setReservationStatus(r._id, status);
      setToast({ type: 'success', text: `${who}'s booking on ${when} is now ${status}.` });
      reload();
    } catch (err) {
      setToast({ type: 'error', text: err.message });
    } finally {
      setBusyId(null);
    }
  }

  const list = data ? data.reservations : [];
  const countOf = (status) => list.filter((r) => r.status === status).length;
  const expectedGuests = list
    .filter((r) => r.status === 'pending' || r.status === 'confirmed')
    .reduce((sum, r) => sum + r.guests, 0);

  const timeSlots = config.data ? config.data.timeSlots : [];
  const sections = config.data ? config.data.sections : [];

  return (
    <section className="container page">
      <PageHeader
        eyebrow="Admin · All bookings"
        title="Bookings"
        actions={
          <Link to="/admin/tables" className="btn">
            Manage tables ↗
          </Link>
        }
      >
        <p>Confirm or reject new bookings, and cancel confirmed ones when needed. The numbers below count what the filters show.</p>
      </PageHeader>

      <div className="cells">
        <Stat value={list.length} label="Bookings shown" />
        <Stat value={countOf('pending')} label="Waiting for you" accent />
        <Stat value={countOf('confirmed')} label="Confirmed" />
        <Stat value={expectedGuests} label="Guests expected" />
      </div>

      <div className="filters">
        <div className="filters__search">
          <FormInput
            label="Search customer"
            type="search"
            placeholder="Name or email"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
          />
        </div>
        <FormInput label="Date" type="date" name="date" value={filters.date} onChange={handleFilter} />
        <FormInput as="select" label="Time" name="time" value={filters.time} onChange={handleFilter}>
          <option value="">Any time</option>
          {timeSlots.map((slot) => (
            <option key={slot} value={slot}>
              {slot}
            </option>
          ))}
        </FormInput>
        <FormInput as="select" label="Status" name="status" value={filters.status} onChange={handleFilter}>
          <option value="">Any status</option>
          {RESERVATION_STATUSES.map((status) => (
            <option key={status} value={status}>
              {label(status)}
            </option>
          ))}
        </FormInput>
        <FormInput as="select" label="Section" name="section" value={filters.section} onChange={handleFilter}>
          <option value="">Any section</option>
          {sections.map((section) => (
            <option key={section} value={section}>
              {label(section)}
            </option>
          ))}
        </FormInput>
        <FormInput as="select" label="Sort by" name="sort" value={filters.sort} onChange={handleFilter}>
          {SORTS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </FormInput>
        <button type="button" className="btn" onClick={resetFilters}>
          Reset
        </button>
      </div>

      {loading && !data && <Spinner label="Loading bookings" />}
      <ErrorMessage error={error} onRetry={reload} />
      {data && list.length === 0 && <EmptyState title="No bookings match">Change or reset the filters.</EmptyState>}

      {list.length > 0 && (
        <ul className={loading ? 'res-list is-updating' : 'res-list'}>
          {list.map((r) => {
            const busy = busyId === r._id;
            return (
              <li key={r._id}>
                <ReservationCard reservation={r} showCustomer>
                  {r.status === 'pending' && (
                    <>
                      <button
                        type="button"
                        className="btn btn--primary btn--small"
                        disabled={busy}
                        onClick={() => changeStatus(r, 'confirmed')}
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        className="btn btn--danger btn--small"
                        disabled={busy}
                        onClick={() => changeStatus(r, 'rejected')}
                      >
                        Reject
                      </button>
                    </>
                  )}
                  {r.status === 'confirmed' && (
                    <button
                      type="button"
                      className="btn btn--danger btn--small"
                      disabled={busy}
                      onClick={() => changeStatus(r, 'cancelled')}
                    >
                      Cancel
                    </button>
                  )}
                </ReservationCard>
              </li>
            );
          })}
        </ul>
      )}

      <Toast toast={toast} onClose={setToast} />
    </section>
  );
}
