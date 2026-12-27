import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useAction } from '../hooks/useApi';
import { validateRegister, passwordChecks, hasErrors } from '../utils/validation';
import PageHeader from '../components/PageHeader';
import FormInput from '../components/FormInput';
import ErrorMessage from '../components/ErrorMessage';

const EMPTY_FORM = { name: '', email: '', phone: '', password: '', confirm: '' };

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from;

  const [form, setForm] = useState(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const registerAction = useAction(register);

  const checks = passwordChecks(form.password);

  function handleChange(e) {
    const { name, value } = e.target;
    setForm({ ...form, [name]: value });
    if (fieldErrors[name]) setFieldErrors({ ...fieldErrors, [name]: '' });
  }

  async function handleSubmit(e) {
    e.preventDefault();

    const errors = validateRegister(form);
    setFieldErrors(errors);
    if (hasErrors(errors)) return;

    try {
      await registerAction.run({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        phone: form.phone.trim() || undefined,
      });
      navigate(from || '/book', { replace: true });
    } catch (err) {
      setFieldErrors(err.errors);
    }
  }

  return (
    <section className="container auth">
      <div>
        <PageHeader eyebrow="Account · New customer" title="Register">
          <p>One account to book tables and follow every booking in one place.</p>
        </PageHeader>
        <ul className="points">
          <li>■ See free tables for every sitting</li>
          <li>■ Book in under a minute</li>
          <li>■ Edit or cancel while a booking is pending</li>
        </ul>
      </div>

      <form className="panel form" onSubmit={handleSubmit} noValidate>
        <FormInput
          label="Full name"
          name="name"
          autoComplete="name"
          value={form.name}
          onChange={handleChange}
          error={fieldErrors.name}
        />
        <FormInput
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          value={form.email}
          onChange={handleChange}
          error={fieldErrors.email}
        />
        <FormInput
          label="Phone (optional)"
          name="phone"
          type="tel"
          inputMode="numeric"
          autoComplete="tel"
          placeholder="01012345678"
          value={form.phone}
          onChange={handleChange}
          error={fieldErrors.phone}
          hint="Egyptian mobile number, 11 digits"
        />

        <div className="field-group">
          <FormInput
            label="Password"
            name="password"
            type="password"
            autoComplete="new-password"
            value={form.password}
            onChange={handleChange}
            error={fieldErrors.password}
          />
          <ul className="checklist" aria-label="Password rules">
            <li className={checks.length ? 'is-ok' : ''}>{checks.length ? '■' : '□'} 8+ characters</li>
            <li className={checks.letter ? 'is-ok' : ''}>{checks.letter ? '■' : '□'} A letter</li>
            <li className={checks.number ? 'is-ok' : ''}>{checks.number ? '■' : '□'} A number</li>
          </ul>
        </div>

        <FormInput
          label="Repeat password"
          name="confirm"
          type="password"
          autoComplete="new-password"
          value={form.confirm}
          onChange={handleChange}
          error={fieldErrors.confirm}
        />

        <ErrorMessage error={registerAction.error} />

        <button type="submit" className="btn btn--primary btn--block" disabled={registerAction.loading}>
          {registerAction.loading ? 'Creating your account…' : '▶ Create account'}
        </button>

        <p className="form__foot">
          Already have an account?{' '}
          <Link to="/login" state={{ from }} className="link">
            Log in ↗
          </Link>
        </p>
      </form>
    </section>
  );
}
