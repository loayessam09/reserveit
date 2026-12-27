import { useState } from 'react';
import { toDayString } from '../api/client';
import { getAvailableTables } from '../api/tables';
import { updateReservation } from '../api/reservations';
import { useApi, useAction } from '../hooks/useApi';
import { useConfig } from '../utils/useConfig';
import { dayString } from '../utils/dates';
import { MAX_DAYS_AHEAD, MAX_GUESTS, NOTE_MAX } from '../utils/constants';
import { validateBooking, hasErrors } from '../utils/validation';
import { plural } from '../utils/format';
import FormInput from './FormInput';
import ErrorMessage from './ErrorMessage';

export default function EditReservationForm({ reservation, onSaved, onClose }) {
  const original = {
    date: toDayString(reservation.date),
    time: reservation.time,
    guests: String(reservation.guests),
    table: reservation.table._id,
    note: reservation.note || '',
  };

  const [form, setForm] = useState(original);
  const [fieldErrors, setFieldErrors] = useState({});
  const [info, setInfo] = useState('');
  const config = useConfig();
  const save = useAction(updateReservation);

  const errors = validateBooking(form);
  const canSearch = !hasErrors(errors);

  const free = useApi(
    () =>
      canSearch
        ? getAvailableTables({ date: form.date, time: form.time, guests: form.guests, sort: 'seats' })
        : Promise.resolve({ tables: [] }),
    [canSearch, form.date, form.time, form.guests]
  );

  const tables = free.data ? [...free.data.tables] : [];
  const current = reservation.table;
  const sameSlot = form.date === original.date && form.time === original.time;
  if (sameSlot && current.seats >= Number(form.guests) && !tables.some((t) => t._id === current._id)) {
    tables.unshift(current);
  }
  const tableId = tables.some((t) => t._id === form.table) ? form.table : '';

  const timeSlots = config.data ? config.data.timeSlots : [form.time];

  function handleChange(e) {
    const { name, value } = e.target;
    setForm({ ...form, [name]: value });
    setInfo('');
  }

  async function handleSubmit(e) {
    e.preventDefault();

    const submitErrors = { ...errors };
    if (!tableId) submitErrors.table = 'Pick a table';
    setFieldErrors(submitErrors);
    if (hasErrors(submitErrors)) return;

    const changes = {};
    if (form.date !== original.date) changes.date = form.date;
    if (form.time !== original.time) changes.time = form.time;
    if (form.guests !== original.guests) changes.guests = Number(form.guests);
    if (tableId !== original.table) changes.table = tableId;
    if (form.note.trim() !== original.note) changes.note = form.note.trim();

    if (Object.keys(changes).length === 0) {
      setInfo('Nothing has changed yet.');
      return;
    }

    try {
      const data = await save.run(reservation._id, changes);
      onSaved(data.reservation);
    } catch (err) {
      setFieldErrors(err.errors);
    }
  }

  return (
    <form className="panel form edit-form" onSubmit={handleSubmit} noValidate>
      <p className="eyebrow">Edit this booking</p>

      <div className="form-grid">
        <FormInput
          label="Date"
          name="date"
          type="date"
          min={dayString(0)}
          max={dayString(MAX_DAYS_AHEAD)}
          value={form.date}
          onChange={handleChange}
          error={errors.date || fieldErrors.date}
        />
        <FormInput as="select" label="Time" name="time" value={form.time} onChange={handleChange} error={fieldErrors.time}>
          {timeSlots.map((slot) => (
            <option key={slot} value={slot}>
              {slot}
            </option>
          ))}
        </FormInput>
        <FormInput
          label="Guests"
          name="guests"
          type="number"
          min="1"
          max={MAX_GUESTS}
          value={form.guests}
          onChange={handleChange}
          error={errors.guests || fieldErrors.guests}
        />
        <FormInput
          as="select"
          label="Table"
          name="table"
          value={tableId}
          onChange={handleChange}
          error={fieldErrors.table}
          hint={free.loading ? 'Checking free tables…' : `${plural(tables.length, 'table')} free at this time`}
        >
          <option value="">Pick a table</option>
          {tables.map((t) => (
            <option key={t._id} value={t._id}>
              {`Table ${t.tableNumber} · ${t.seats} seats · ${t.section}${t._id === current._id ? ' (current)' : ''}`}
            </option>
          ))}
        </FormInput>
      </div>

      <FormInput
        as="textarea"
        label="Note (optional)"
        name="note"
        maxLength={NOTE_MAX}
        value={form.note}
        onChange={handleChange}
        error={fieldErrors.note}
        hint={`${form.note.length}/${NOTE_MAX}`}
      />

      <ErrorMessage error={free.error} onRetry={free.reload} />
      <ErrorMessage error={save.error} />
      {info && <p className="notice">{info}</p>}

      <div className="btn-row">
        <button type="submit" className="btn btn--primary" disabled={save.loading}>
          {save.loading ? 'Saving…' : '▶ Save changes'}
        </button>
        <button type="button" className="btn" onClick={onClose}>
          Close
        </button>
      </div>
    </form>
  );
}
