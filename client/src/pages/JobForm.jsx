import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../api/client';
import Field from '../components/Field';
import Spinner from '../components/Spinner';
import { errMsg } from '../utils/format';

const BLANK = {
  title: '', company: '', description: '', location: '', jobType: 'full-time', workMode: 'onsite',
  experienceMin: 0, experienceMax: 2, salaryMin: '', salaryMax: '', skills: '',
};

export default function JobForm() {
  const { id } = useParams(); // present when editing
  const navigate = useNavigate();
  const [form, setForm] = useState(BLANK);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(!!id);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  useEffect(() => {
    if (!id) return;
    api.get(`/jobs/${id}`).then(({ data }) => {
      const j = data.job;
      setForm({ ...j, skills: j.skills.join(', ') });
    }).catch((e) => toast.error(errMsg(e))).finally(() => setLoading(false));
  }, [id]);

  const validate = () => {
    const e = {};
    if (!form.title.trim()) e.title = 'Job title is required';
    if (!form.location.trim()) e.location = 'Location is required';
    if (form.description.trim().length < 30) e.description = 'Describe the role in at least 30 characters';
    if (Number(form.experienceMax) < Number(form.experienceMin)) e.experienceMax = 'Max cannot be below min';
    if (form.salaryMax !== '' && Number(form.salaryMax) < Number(form.salaryMin || 0)) e.salaryMax = 'Max cannot be below min';
    setErrors(e);
    return !Object.keys(e).length;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    if (!validate()) return;
    setBusy(true);
    const payload = {
      ...form,
      experienceMin: Number(form.experienceMin), experienceMax: Number(form.experienceMax),
      salaryMin: Number(form.salaryMin || 0), salaryMax: Number(form.salaryMax || 0),
    };
    try {
      if (id) await api.put(`/jobs/${id}`, payload); else await api.post('/jobs', payload);
      toast.success(id ? 'Job updated' : 'Job posted');
      navigate('/recruiter');
    } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };

  if (loading) return <Spinner />;
  return (
    <form onSubmit={submit} noValidate className="panel mx-auto max-w-3xl space-y-4 p-6">
      <h1 className="text-xl font-extrabold">{id ? 'Edit job' : 'Post a job'}</h1>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Job title" error={errors.title}><input className={`input ${errors.title ? 'input-error' : ''}`} value={form.title} onChange={set('title')} /></Field>
        <Field label="Company" hint="Defaults to your company if left empty"><input className="input" value={form.company} onChange={set('company')} /></Field>
        <Field label="Location" error={errors.location}><input className={`input ${errors.location ? 'input-error' : ''}`} value={form.location} onChange={set('location')} placeholder="Baner, Pune" /></Field>
        <Field label="Skills" hint="Comma separated"><input className="input" value={form.skills} onChange={set('skills')} placeholder="React.js, Node.js, MongoDB" /></Field>
        <Field label="Job type"><select className="input" value={form.jobType} onChange={set('jobType')}>{['full-time', 'part-time', 'internship', 'contract'].map((t) => <option key={t}>{t}</option>)}</select></Field>
        <Field label="Work mode"><select className="input" value={form.workMode} onChange={set('workMode')}>{['onsite', 'hybrid', 'remote'].map((t) => <option key={t}>{t}</option>)}</select></Field>
        <Field label="Min experience (years)"><input className="input" type="number" min="0" step="0.5" value={form.experienceMin} onChange={set('experienceMin')} /></Field>
        <Field label="Max experience (years)" error={errors.experienceMax}><input className="input" type="number" min="0" step="0.5" value={form.experienceMax} onChange={set('experienceMax')} /></Field>
        <Field label="Min salary (₹ per year)"><input className="input" type="number" min="0" step="10000" value={form.salaryMin} onChange={set('salaryMin')} /></Field>
        <Field label="Max salary (₹ per year)" error={errors.salaryMax}><input className="input" type="number" min="0" step="10000" value={form.salaryMax} onChange={set('salaryMax')} /></Field>
      </div>
      <Field label="Description" error={errors.description}>
        <textarea rows={7} className={`input ${errors.description ? 'input-error' : ''}`} value={form.description} onChange={set('description')} />
      </Field>
      <div className="flex gap-2">
        <button className="btn-primary" disabled={busy}>{busy ? 'Saving…' : id ? 'Save changes' : 'Publish job'}</button>
        <button type="button" className="btn-ghost" onClick={() => navigate('/recruiter')}>Cancel</button>
      </div>
    </form>
  );
}
