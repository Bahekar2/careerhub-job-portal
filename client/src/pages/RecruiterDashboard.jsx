import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../api/client';
import Spinner from '../components/Spinner';
import EmptyState from '../components/EmptyState';
import { useLiveUpdates } from '../context/SocketContext';
import { errMsg, formatDate } from '../utils/format';

export default function RecruiterDashboard() {
  const { tick } = useLiveUpdates();
  const [jobs, setJobs] = useState(null);
  const [counts, setCounts] = useState({});

  const load = useCallback(async () => {
    const { data } = await api.get('/jobs/mine');
    setJobs(data.jobs);
    // Applicant counts per job (one request per job keeps the API simple)
    const entries = await Promise.all(
      data.jobs.map((j) => api.get(`/applications/job/${j._id}`).then((r) => [j._id, r.data.applications.length]))
    );
    setCounts(Object.fromEntries(entries));
  }, []);
  useEffect(() => { load().catch((e) => toast.error(errMsg(e))); }, [load, tick]);

  const toggle = async (job) => {
    try {
      await api.put(`/jobs/${job._id}`, { ...job, skills: job.skills, status: job.status === 'open' ? 'closed' : 'open' });
      toast.success(job.status === 'open' ? 'Job closed' : 'Job reopened'); load();
    } catch (e) { toast.error(errMsg(e)); }
  };
  const remove = async (job) => {
    if (!window.confirm(`Delete "${job.title}"? This cannot be undone.`)) return;
    try { await api.delete(`/jobs/${job._id}`); toast.success('Job deleted'); load(); }
    catch (e) { toast.error(errMsg(e)); }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold">Your job postings</h1>
        <Link to="/recruiter/jobs/new" className="btn-primary">Post a job</Link>
      </div>
      {!jobs ? <Spinner /> : jobs.length === 0 ? (
        <EmptyState title="You have not posted any jobs" text="Post your first job to start receiving applications." action={<Link to="/recruiter/jobs/new" className="btn-primary">Post a job</Link>} />
      ) : (
        <div className="panel overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-ink/10 text-ink/60">
              <tr><th className="p-3">Job</th><th className="p-3">Status</th><th className="p-3">Views</th><th className="p-3">Applicants</th><th className="p-3">Posted</th><th className="p-3" /></tr>
            </thead>
            <tbody>
              {jobs.map((j) => (
                <tr key={j._id} className="border-b border-ink/5 last:border-0">
                  <td className="p-3"><Link className="font-semibold hover:underline" to={`/jobs/${j._id}`}>{j.title}</Link><p className="text-xs text-ink/60">{j.location}</p></td>
                  <td className="p-3">{j.status}</td>
                  <td className="p-3">{j.views}</td>
                  <td className="p-3"><Link className="font-semibold text-pine underline" to={`/recruiter/jobs/${j._id}/applicants`}>{counts[j._id] ?? '…'} applicants</Link></td>
                  <td className="p-3 text-ink/70">{formatDate(j.createdAt)}</td>
                  <td className="space-x-2 p-3 text-right">
                    <Link className="btn-ghost" to={`/recruiter/jobs/${j._id}/edit`}>Edit</Link>
                    <button className="btn-ghost" onClick={() => toggle(j)}>{j.status === 'open' ? 'Close' : 'Reopen'}</button>
                    <button className="btn-danger" onClick={() => remove(j)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
