import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Field from '../components/Field';
import { homeFor } from '../components/ProtectedRoute';
import { errMsg } from '../utils/format';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'seeker', company: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Enter your name';
    if (!/^\S+@\S+\.\S+$/.test(form.email)) e.email = 'Enter a valid email address';
    if (form.password.length < 6) e.password = 'Use at least 6 characters';
    if (form.role === 'recruiter' && !form.company.trim()) e.company = 'Enter your company name';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    if (!validate()) return;
    setBusy(true); setServerError('');
    try {
      const user = await register(form);
      navigate(homeFor(user.role), { replace: true });
    } catch (e) { setServerError(errMsg(e)); } finally { setBusy(false); }
  };

  return (
    <div className="mx-auto max-w-md">
      <h1 className="text-2xl font-extrabold">Create your account</h1>
      <form onSubmit={submit} noValidate className="panel mt-5 space-y-4 p-6">
        {serverError && <p role="alert" className="rounded bg-red-50 p-3 text-sm text-red-700">{serverError}</p>}
        <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="I am a">
          {[['seeker', 'Job seeker'], ['recruiter', 'Recruiter']].map(([v, l]) => (
            <button type="button" key={v} role="radio" aria-checked={form.role === v}
              onClick={() => setForm({ ...form, role: v })}
              className={`rounded-md border px-3 py-2 text-sm font-semibold ${form.role === v ? 'border-pine bg-pine-tint text-pine-dark' : 'border-ink/20'}`}>{l}</button>
          ))}
        </div>
        <Field label="Full name" error={errors.name}><input className={`input ${errors.name ? 'input-error' : ''}`} value={form.name} onChange={set('name')} autoComplete="name" /></Field>
        <Field label="Email" error={errors.email}><input className={`input ${errors.email ? 'input-error' : ''}`} type="email" value={form.email} onChange={set('email')} autoComplete="email" /></Field>
        <Field label="Password" error={errors.password} hint="At least 6 characters"><input className={`input ${errors.password ? 'input-error' : ''}`} type="password" value={form.password} onChange={set('password')} autoComplete="new-password" /></Field>
        {form.role === 'recruiter' && (
          <Field label="Company" error={errors.company}><input className={`input ${errors.company ? 'input-error' : ''}`} value={form.company} onChange={set('company')} /></Field>
        )}
        <button className="btn-primary w-full" disabled={busy}>{busy ? 'Creating account…' : 'Create account'}</button>
        <p className="text-center text-sm text-ink/70">Already registered? <Link className="font-semibold text-pine underline" to="/login">Log in</Link></p>
      </form>
    </div>
  );
}
