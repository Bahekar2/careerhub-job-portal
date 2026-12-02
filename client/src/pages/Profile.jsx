import { useState } from 'react';
import toast from 'react-hot-toast';
import api from '../api/client';
import Field from '../components/Field';
import { useAuth } from '../context/AuthContext';
import { errMsg, formatDate } from '../utils/format';

export default function Profile() {
  const { user, setUser } = useAuth();
  const [form, setForm] = useState({
    name: user.name, headline: user.headline || '', location: user.location || '',
    experienceYears: user.experienceYears ?? 0, skills: (user.skills || []).join(', '),
  });
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '' });
  const [errors, setErrors] = useState({});
  const [file, setFile] = useState(null);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const save = async (e) => {
    e.preventDefault();
    const err = {};
    if (!form.name.trim()) err.name = 'Name is required';
    if (form.experienceYears === '' || Number(form.experienceYears) < 0) err.experienceYears = 'Enter 0 or more';
    setErrors(err);
    if (Object.keys(err).length) return;
    try {
      const { data } = await api.put('/auth/profile', form);
      setUser(data.user); toast.success('Profile saved');
    } catch (x) { toast.error(errMsg(x)); }
  };

  const upload = async () => {
    if (!file) return toast.error('Choose a PDF, DOC or DOCX file first');
    if (file.size > 2 * 1024 * 1024) return toast.error('File must be under 2 MB');
    const body = new FormData();
    body.append('resume', file);
    try {
      const { data } = await api.post('/auth/resume', body);
      setUser(data.user); setFile(null); toast.success('Resume uploaded');
    } catch (x) { toast.error(errMsg(x)); }
  };

  const download = async () => {
    try {
      const res = await api.get(`/auth/resume/${user._id}`, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = Object.assign(document.createElement('a'), { href: url, download: user.resume.originalName });
      a.click(); URL.revokeObjectURL(url);
    } catch (x) { toast.error(errMsg(x)); }
  };

  const changePw = async (e) => {
    e.preventDefault();
    try { await api.put('/auth/password', pw); toast.success('Password updated'); setPw({ currentPassword: '', newPassword: '' }); }
    catch (x) { toast.error(errMsg(x)); }
  };

  return (
    <div className="mx-auto grid max-w-4xl gap-6 md:grid-cols-2">
      <form onSubmit={save} noValidate className="panel space-y-4 p-6 md:col-span-2">
        <h1 className="text-xl font-extrabold">Your profile</h1>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Name" error={errors.name}><input className="input" value={form.name} onChange={set('name')} /></Field>
          <Field label="Headline"><input className="input" value={form.headline} onChange={set('headline')} placeholder="MERN developer, 1 year experience" /></Field>
          <Field label="Location"><input className="input" value={form.location} onChange={set('location')} placeholder="Pune" /></Field>
          <Field label="Years of experience" error={errors.experienceYears}><input className="input" type="number" min="0" step="0.5" value={form.experienceYears} onChange={set('experienceYears')} /></Field>
        </div>
        <Field label="Skills" hint="Comma separated. Job matches use exactly these skills, so list only what you can show.">
          <input className="input" value={form.skills} onChange={set('skills')} placeholder="React.js, Node.js, MongoDB" />
        </Field>
        <button className="btn-primary">Save profile</button>
      </form>

      <section className="panel space-y-3 p-6">
        <h2 className="font-bold">Resume</h2>
        {user.resume?.filename ? (
          <p className="text-sm">Current file: <b>{user.resume.originalName}</b> (uploaded {formatDate(user.resume.uploadedAt)}) <button className="ml-1 font-semibold text-pine underline" onClick={download}>Download</button></p>
        ) : <p className="text-sm text-ink/60">No resume uploaded yet.</p>}
        <input type="file" accept=".pdf,.doc,.docx" onChange={(e) => setFile(e.target.files[0])} className="block w-full text-sm" aria-label="Resume file" />
        <p className="text-xs text-ink/55">PDF, DOC or DOCX, up to 2 MB. Only recruiters you apply to can open it.</p>
        <button className="btn-primary" onClick={upload}>{user.resume?.filename ? 'Replace resume' : 'Upload resume'}</button>
      </section>

      <form onSubmit={changePw} className="panel space-y-3 p-6">
        <h2 className="font-bold">Change password</h2>
        <Field label="Current password"><input className="input" type="password" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} autoComplete="current-password" required /></Field>
        <Field label="New password"><input className="input" type="password" minLength={6} value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} autoComplete="new-password" required /></Field>
        <button className="btn-ghost">Update password</button>
      </form>
    </div>
  );
}
