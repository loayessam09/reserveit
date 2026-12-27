import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { formatDate } from '../api/client';
import { createReservation } from '../api/reservations';
import { useAction } from '../hooks/useApi';
import { useConfig } from '../utils/useConfig';
import { dayString } from '../utils/dates';
import { MAX_DAYS_AHEAD, MAX_GUESTS, NOTE_MAX } from '../utils/constants';
import { validateBooking, hasErrors } from '../utils/validation';
import { tableCode, plural } from '../utils/format';
import PageHeader from '../components/PageHeader';
import FormInput from '../components/FormInput';
import SlotPicker from '../components/SlotPicker';
import FilterChips from '../components/FilterChips';
import FreeTables from '../components/FreeTables';
import StatusBadge from '../components/StatusBadge';
import ErrorMessage from '../components/ErrorMessage';

const STEPS = ['Date & guests', 'Time', 'Table', 'Confirm'];

export default function BookTable() {
  const [searchParams] = useSearchParams();
  const config = useConfig();

  const [date, setDate] = useState(dayString(0));
  const [guests, setGuests] = useState('2');
  const [time, setTime] = useState('');
  const [section, setSection] = useState(searchParams.get('section') || '');
  const [table, setTable] = useState(null);
  const [note, setNote] = useState('');

  const [refreshKey, setRefreshKey] = useState(0);
  const [booked, setBooked] = useState(null);
  const booking = useAction(createReservation);

  const errors = validateBooking({ date, guests });
  const step1Done = !hasErrors(errors);

  let currentStep = 3;
  if (!table) currentStep = 2;
  if (!time) currentStep = 1;
  if (!step1Done) currentStep = 0;

  function changeDate(e) {
    setDate(e.target.value);
    setTime('');
    setTable(null);
    booking.setError(null);
  }
  function changeGuests(e) {
    setGuests(e.target.value);
    setTime('');
    setTable(null);
    booking.setError(null);
  }
  function changeTime(value) {
    setTime(value);
    setTable(null);
    booking.setError(null);
  }
  function changeSection(value) {
    setSection(value);
    setTable(null);
    booking.setError(null);
  }
  function pickTable(value) {
    setTable(value);
    booking.setError(null);
  }

  async function handleBook(e) {
    e.preventDefault();
    if (!table) return;

    try {
      const data = await booking.run({ table: table._id, date, time, guests: Number(guests), note: note.trim() });
      setBooked(data.reservation);
      window.scrollTo(0, 0);
    } catch (err) {
      if (err.status === 409) {
        setTable(null);
        setRefreshKey((key) => key + 1);
      }
    }
  }

  function bookAnother() {
    setBooked(null);
    setTime('');
    setTable(null);
    setNote('');
    setRefreshKey((key) => key + 1);
  }

  if (booked) return <BookingDone reservation={booked} onBookAnother={bookAnother} />;

  return (
    <section className="container page">
      <PageHeader eyebrow="Customer · New booking" title="Book a table">
        <p>Four quick steps. Free tables update as you choose, so what you see is what you can book.</p>
      </PageHeader>

      <ol className="progress" aria-label="Booking steps">
        {STEPS.map((step, i) => {
          let className = '';
          if (i < currentStep) className = 'is-done';
          if (i === currentStep) className = 'is-current';
          return (
            <li key={step} className={className} aria-current={i === currentStep ? 'step' : undefined}>
              <span className="progress__num">{String(i + 1).padStart(2, '0')}</span> {step}
            </li>
          );
        })}
      </ol>

      <div className="book-layout">
        <div>
          <section className="step">
            <h2 className="step__title">
              <span className="step__num">01</span> Date and guests
            </h2>
            <div className="form-grid">
              <FormInput
                label="Date"
                type="date"
                min={dayString(0)}
                max={dayString(MAX_DAYS_AHEAD)}
                value={date}
                onChange={changeDate}
                error={errors.date}
                hint={`Today up to ${MAX_DAYS_AHEAD} days ahead`}
              />
              <FormInput
                label="Guests"
                type="number"
                min="1"
                max={MAX_GUESTS}
                value={guests}
                onChange={changeGuests}
                error={errors.guests}
                hint={`1 to ${MAX_GUESTS} people`}
              />
            </div>
          </section>

          {step1Done && (
            <section className="step">
              <h2 className="step__title">
                <span className="step__num">02</span> Pick a time
              </h2>
              <SlotPicker date={date} guests={guests} value={time} onChange={changeTime} refreshKey={refreshKey} />
            </section>
          )}

          {step1Done && time && (
            <section className="step">
              <h2 className="step__title">
                <span className="step__num">03</span> Pick a table
              </h2>
              <div className="stack">
                <FilterChips
                  label="Section"
                  allLabel="Any section"
                  options={config.data ? config.data.sections : []}
                  value={section}
                  onChange={changeSection}
                />
                <FreeTables
                  date={date}
                  time={time}
                  guests={guests}
                  section={section}
                  selectedId={table?._id}
                  onSelect={pickTable}
                  refreshKey={refreshKey}
                />
              </div>
            </section>
          )}
        </div>

        <aside className="panel book-summary">
          <p className="eyebrow">04 · Your booking</p>
          <dl className="summary">
            <SummaryRow label="Date" value={step1Done ? formatDate(date) : ''} />
            <SummaryRow label="Guests" value={step1Done ? guests : ''} />
            <SummaryRow label="Time" value={time} />
            <SummaryRow label="Section" value={time ? section || 'Any' : ''} />
            <SummaryRow
              label="Table"
              value={table ? `${tableCode(table.tableNumber)} · ${plural(table.seats, 'seat')} · ${table.section}` : ''}
            />
          </dl>

          <form className="form" onSubmit={handleBook} noValidate>
            <FormInput
              as="textarea"
              label="Note (optional)"
              placeholder="Birthday, high chair, near the window…"
              maxLength={NOTE_MAX}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              error={booking.error?.errors?.note}
              hint={`${note.length}/${NOTE_MAX}`}
            />
            <ErrorMessage error={booking.error} />
            <button type="submit" className="btn btn--primary btn--block" disabled={!table || booking.loading}>
              {booking.loading ? 'Booking…' : table ? '▶▶ Confirm booking' : 'Pick a table first'}
            </button>
          </form>
        </aside>
      </div>
    </section>
  );
}

function SummaryRow({ label, value }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd className={value ? '' : 'is-empty'}>{value || '—'}</dd>
    </div>
  );
}

function BookingDone({ reservation, onBookAnother }) {
  const { table, date, time, guests, note } = reservation;

  return (
    <section className="container page">
      <div className="done">
        <p className="eyebrow">Booking received · {formatDate(date)}</p>
        <h1 className="pixel done__title">Booked</h1>
        <p className="done__text">
          Table {table.tableNumber} is held for you. The restaurant will confirm it soon. Until then you can still edit
          or cancel it from My bookings.
        </p>

        <dl className="summary">
          <SummaryRow label="Status" value={<StatusBadge status={reservation.status} />} />
          <SummaryRow label="Date" value={formatDate(date)} />
          <SummaryRow label="Time" value={time} />
          <SummaryRow label="Guests" value={plural(guests, 'guest')} />
          <SummaryRow label="Table" value={`${tableCode(table.tableNumber)} · ${table.section}`} />
          {note && <SummaryRow label="Note" value={note} />}
        </dl>

        <div className="btn-row">
          <Link to="/my-reservations" className="btn btn--primary">
            ▶ See my bookings
          </Link>
          <button type="button" className="btn" onClick={onBookAnother}>
            Book another table
          </button>
        </div>
      </div>
    </section>
  );
}
