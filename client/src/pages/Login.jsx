import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Field from '../components/Field';
import { homeFor } from '../components/ProtectedRoute';
import { errMsg } from '../utils/format';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [busy, setBusy] = useState(false);

  const validate = () => {
    const e = {};
    if (!/^\S+@\S+\.\S+$/.test(form.email)) e.email = 'Enter a valid email address';
    if (!form.password) e.password = 'Enter your password';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    if (!validate()) return;
    setBusy(true); setServerError('');
    try {
      const user = await login(form.email, form.password);
      navigate(location.state?.from?.pathname || homeFor(user.role), { replace: true });
    } catch (e) { setServerError(errMsg(e)); } finally { setBusy(false); }
  };

  return (
    <div className="mx-auto max-w-md">
      <h1 className="text-2xl font-extrabold">Log in</h1>
      <form onSubmit={submit} noValidate className="panel mt-5 space-y-4 p-6">
        {serverError && <p role="alert" className="rounded bg-red-50 p-3 text-sm text-red-700">{serverError}</p>}
        <Field label="Email" error={errors.email}>
          <input className={`input ${errors.email ? 'input-error' : ''}`} type="email" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </Field>
        <Field label="Password" error={errors.password}>
          <input className={`input ${errors.password ? 'input-error' : ''}`} type="password" autoComplete="current-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </Field>
        <button className="btn-primary w-full" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button>
        <p className="text-center text-sm text-ink/70">New here? <Link className="font-semibold text-pine underline" to="/register">Create an account</Link></p>
      </form>
    </div>
  );
}
