import { useState } from 'react';
import { useAction } from '../hooks/useApi';
import { validateTable, hasErrors } from '../utils/validation';
import { MAX_SEATS } from '../utils/constants';
import { label } from '../utils/format';
import FormInput from './FormInput';
import ErrorMessage from './ErrorMessage';

const EMPTY_FORM = { tableNumber: '', seats: '', section: '', isActive: true };

export default function TableForm({ table, sections, onSubmit, onCancel, submitLabel }) {
  const [form, setForm] = useState(
    table
      ? { tableNumber: String(table.tableNumber), seats: String(table.seats), section: table.section, isActive: table.isActive }
      : EMPTY_FORM
  );
  const [fieldErrors, setFieldErrors] = useState({});
  const save = useAction(onSubmit);

  function handleChange(e) {
    const { name, value, type, checked } = e.target;
    setForm({ ...form, [name]: type === 'checkbox' ? checked : value });
    if (fieldErrors[name]) setFieldErrors({ ...fieldErrors, [name]: '' });
  }

  async function handleSubmit(e) {
    e.preventDefault();

    const errors = validateTable(form);
    setFieldErrors(errors);
    if (hasErrors(errors)) return;

    try {
      await save.run({
        tableNumber: Number(form.tableNumber),
        seats: Number(form.seats),
        section: form.section,
        isActive: form.isActive,
      });
      if (!table) setForm(EMPTY_FORM);
    } catch (err) {
      setFieldErrors(err.errors);
    }
  }

  return (
    <form className="form" onSubmit={handleSubmit} noValidate>
      <div className="form-grid form-grid--two">
        <FormInput
          label="Table number"
          name="tableNumber"
          type="number"
          min="1"
          value={form.tableNumber}
          onChange={handleChange}
          error={fieldErrors.tableNumber}
        />
        <FormInput
          label="Seats"
          name="seats"
          type="number"
          min="1"
          max={MAX_SEATS}
          value={form.seats}
          onChange={handleChange}
          error={fieldErrors.seats}
        />
      </div>

      <FormInput as="select" label="Section" name="section" value={form.section} onChange={handleChange} error={fieldErrors.section}>
        <option value="">Pick a section</option>
        {sections.map((section) => (
          <option key={section} value={section}>
            {label(section)}
          </option>
        ))}
      </FormInput>

      <label className="check">
        <input type="checkbox" name="isActive" checked={form.isActive} onChange={handleChange} />
        Open for booking
      </label>

      <ErrorMessage error={save.error} />

      <div className="btn-row">
        <button type="submit" className="btn btn--primary" disabled={save.loading}>
          {save.loading ? 'Saving…' : submitLabel}
        </button>
        {onCancel && (
          <button type="button" className="btn" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
