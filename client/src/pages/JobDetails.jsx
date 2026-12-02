import { useEffect, useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import Spinner from '../components/Spinner';
import { errMsg, formatSalary, formatExp, formatDate } from '../utils/format';

export default function JobDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [job, setJob] = useState(null);
  const [match, setMatch] = useState(null);
  const [applied, setApplied] = useState(false);
  const [cover, setCover] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get(`/jobs/${id}`).then((r) => setJob(r.data.job)).catch((e) => setError(errMsg(e)));
    if (user?.role === 'seeker') {
      api.get(`/jobs/${id}/match`).then((r) => setMatch(r.data.match));
      api.get('/applications/mine').then((r) => setApplied(r.data.applications.some((a) => a.job?._id === id)));
    }
  }, [id, user]);

  const submit = async () => {
    setBusy(true);
    try {
      await api.post(`/jobs/${id}/apply`, { coverLetter: cover });
      toast.success('Application sent');
      setApplied(true);
    } catch (e) {
      toast.error(errMsg(e));
    } finally { setBusy(false); }
  };

  if (error) return <p className="panel p-6 text-red-700">{error}</p>;
  if (!job) return <Spinner />;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
      <article className="panel p-6">
        <h1 className="text-2xl font-extrabold">{job.title}</h1>
        <p className="mt-1 text-ink/70">{job.company} · {job.location} · posted {formatDate(job.createdAt)}</p>
        <dl className="mt-5 grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
          {[['Salary', formatSalary(job.salaryMin, job.salaryMax)], ['Experience', formatExp(job.experienceMin, job.experienceMax)],
            ['Type', job.jobType], ['Work mode', job.workMode]].map(([k, v]) => (
            <div key={k}><dt className="text-ink/55">{k}</dt><dd className="font-semibold">{v}</dd></div>
          ))}
        </dl>
        <h2 className="mt-6 font-bold">About the role</h2>
        <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink/85">{job.description}</p>
        <h2 className="mt-6 font-bold">Skills</h2>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {job.skills.map((s) => <span key={s} className="rounded bg-pine-tint px-2 py-0.5 text-xs font-medium text-pine-dark">{s}</span>)}
        </div>
      </article>

      <aside className="space-y-4">
        {!user && (
          <div className="panel p-5 text-sm">
            <p className="font-semibold">Log in to apply</p>
            <Link to="/login" state={{ from: { pathname: `/jobs/${id}` } }} className="btn-primary mt-3 w-full">Log in</Link>
          </div>
        )}
        {user?.role === 'seeker' && (
          <>
            {match && (
              <div className="panel p-5">
                <p className="text-3xl font-extrabold text-pine">{match.score}%</p>
                <p className="text-sm text-ink/60">match with your profile</p>
                {match.matched.length > 0 && <p className="mt-3 text-sm"><b>You have:</b> {match.matched.join(', ')}</p>}
                {match.missing.length > 0 && <p className="mt-2 text-sm"><b>To learn:</b> {match.missing.join(', ')}</p>}
              </div>
            )}
            <div className="panel p-5">
              {applied ? (
                <p className="text-sm font-semibold text-pine-dark">You applied to this job. <Link className="underline" to="/dashboard">Track it</Link></p>
              ) : !user.resume?.filename ? (
                <p className="text-sm">Add a resume before applying. <Link className="font-semibold underline" to="/profile">Open profile</Link></p>
              ) : (
                <>
                  <label className="text-sm font-semibold" htmlFor="cover">Cover note (optional)</label>
                  <textarea id="cover" rows={4} maxLength={3000} className="input mt-1" value={cover} onChange={(e) => setCover(e.target.value)} />
                  <button className="btn-primary mt-3 w-full" onClick={submit} disabled={busy}>{busy ? 'Sending…' : 'Apply now'}</button>
                </>
              )}
            </div>
          </>
        )}
        {user && user.role !== 'seeker' && (
          <button className="btn-ghost w-full" onClick={() => navigate('/recruiter')}>Back to dashboard</button>
        )}
      </aside>
    </div>
  );
}
