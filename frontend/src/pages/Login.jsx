import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useAction } from '../hooks/useApi';
import { validateLogin, hasErrors } from '../utils/validation';
import PageHeader from '../components/PageHeader';
import FormInput from '../components/FormInput';
import ErrorMessage from '../components/ErrorMessage';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from;

  const [form, setForm] = useState({ email: '', password: '' });
  const [fieldErrors, setFieldErrors] = useState({});
  const loginAction = useAction(login);

  function handleChange(e) {
    const { name, value } = e.target;
    setForm({ ...form, [name]: value });
    if (fieldErrors[name]) setFieldErrors({ ...fieldErrors, [name]: '' });
  }

  async function handleSubmit(e) {
    e.preventDefault();

    const errors = validateLogin(form);
    setFieldErrors(errors);
    if (hasErrors(errors)) return;

    try {
      const user = await loginAction.run(form.email.trim(), form.password);
      const home = user.role === 'admin' ? '/admin' : '/book';
      navigate(from || home, { replace: true });
    } catch (err) {
      setFieldErrors(err.errors);
    }
  }

  return (
    <section className="container auth">
      <div>
        <PageHeader eyebrow="Account · Log in" title="Log in">
          <p>Welcome back. Log in to book a table and keep track of your bookings.</p>
        </PageHeader>
        {from && (
          <p className="notice">
            <span aria-hidden="true">◐</span> Log in first to open that page. We will take you there right after.
          </p>
        )}
      </div>

      <form className="panel form" onSubmit={handleSubmit} noValidate>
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
          label="Password"
          name="password"
          type="password"
          autoComplete="current-password"
          value={form.password}
          onChange={handleChange}
          error={fieldErrors.password}
        />

        <ErrorMessage error={loginAction.error} />

        <button type="submit" className="btn btn--primary btn--block" disabled={loginAction.loading}>
          {loginAction.loading ? 'Logging in…' : '▶ Log in'}
        </button>

        <p className="form__foot">
          No account yet?{' '}
          <Link to="/register" state={{ from }} className="link">
            Register ↗
          </Link>
        </p>
      </form>
    </section>
  );
}
