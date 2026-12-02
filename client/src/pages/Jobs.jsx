import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../api/client';
import JobCard from '../components/JobCard';
import Pagination from '../components/Pagination';
import Spinner from '../components/Spinner';
import EmptyState from '../components/EmptyState';
import { errMsg } from '../utils/format';

const EMPTY = { q: '', location: '', jobType: '', workMode: '', skills: '', minExp: '', minSalary: '', sort: 'newest' };

export default function Jobs() {
  const [params, setParams] = useSearchParams();
  const filters = { ...EMPTY, ...Object.fromEntries(params) };
  const page = Number(params.get('page')) || 1;

  const [form, setForm] = useState(filters); // what the user is typing
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  // Fetch whenever the URL (the applied filters) changes
  useEffect(() => {
    const query = { ...Object.fromEntries(params), limit: 8 };
    if (query.minSalary) query.minSalary = Number(query.minSalary) * 100000; // LPA -> INR
    setData(null);
    api.get('/jobs', { params: query })
      .then((r) => { setData(r.data); setError(''); })
      .catch((e) => setError(errMsg(e)));
  }, [params]);

  const apply = (e) => {
    e?.preventDefault();
    const next = {};
    Object.entries(form).forEach(([k, v]) => { if (v !== '' && !(k === 'sort' && v === 'newest')) next[k] = v; });
    setParams(next);
  };
  const reset = () => { setForm(EMPTY); setParams({}); };
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  return (
    <div>
      <div className="mb-8 max-w-2xl">
        <h1 className="text-3xl font-extrabold tracking-tight">Find a role that fits where you are now</h1>
        <p className="mt-2 text-ink/70">Filter by experience, work mode and skills. Log in as a job seeker to see how well each role matches your profile.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[17rem_1fr]">
        <form onSubmit={apply} className="panel h-fit space-y-3 p-4" aria-label="Job filters">
          <input className="input" placeholder="Title, company or skill" value={form.q} onChange={set('q')} aria-label="Search" />
          <input className="input" placeholder="Location (e.g. Pune)" value={form.location} onChange={set('location')} aria-label="Location" />
          <select className="input" value={form.jobType} onChange={set('jobType')} aria-label="Job type">
            <option value="">Any job type</option>
            {['full-time', 'part-time', 'internship', 'contract'].map((t) => <option key={t}>{t}</option>)}
          </select>
          <select className="input" value={form.workMode} onChange={set('workMode')} aria-label="Work mode">
            <option value="">Any work mode</option>
            {['onsite', 'hybrid', 'remote'].map((t) => <option key={t}>{t}</option>)}
          </select>
          <input className="input" placeholder="Skills, comma separated" value={form.skills} onChange={set('skills')} aria-label="Skills" />
          <input className="input" type="number" min="0" step="0.5" placeholder="My experience (years)" value={form.minExp} onChange={set('minExp')} aria-label="My experience in years" />
          <input className="input" type="number" min="0" step="0.5" placeholder="Minimum salary (LPA)" value={form.minSalary} onChange={set('minSalary')} aria-label="Minimum salary in LPA" />
          <select className="input" value={form.sort} onChange={set('sort')} aria-label="Sort by">
            <option value="newest">Newest first</option>
            <option value="salary">Highest salary</option>
            <option value="views">Most viewed</option>
          </select>
          <div className="flex gap-2">
            <button className="btn-primary flex-1" type="submit">Apply filters</button>
            <button className="btn-ghost" type="button" onClick={reset}>Reset</button>
          </div>
        </form>

        <section aria-live="polite">
          {error && <p className="panel p-4 text-sm text-red-700">{error}</p>}
          {!data && !error && <Spinner />}
          {data && (
            <>
              <p className="mb-3 text-sm text-ink/60">{data.total} open {data.total === 1 ? 'job' : 'jobs'}</p>
              {data.jobs.length === 0 ? (
                <EmptyState title="No jobs match these filters" text="Try removing a filter or searching a broader skill." />
              ) : (
                <div className="grid gap-3">{data.jobs.map((j) => <JobCard key={j._id} job={j} />)}</div>
              )}
              <Pagination page={page} pages={data.pages} onChange={(p) => setParams({ ...Object.fromEntries(params), page: p })} />
            </>
          )}
        </section>
      </div>
    </div>
  );
}
