import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../api/client';
import StatusBadge from '../components/StatusBadge';
import JobCard from '../components/JobCard';
import Spinner from '../components/Spinner';
import EmptyState from '../components/EmptyState';
import { useAuth } from '../context/AuthContext';
import { useLiveUpdates } from '../context/SocketContext';
import { errMsg, formatDate } from '../utils/format';

export default function SeekerDashboard() {
  const { user } = useAuth();
  const { tick } = useLiveUpdates();
  const [apps, setApps] = useState(null);
  const [recs, setRecs] = useState(null);

  const load = useCallback(() => {
    api.get('/applications/mine').then((r) => setApps(r.data.applications));
  }, []);
  // Reloads on mount and whenever the server pushes a real-time status change
  useEffect(load, [load, tick]);
  useEffect(() => { api.get('/jobs/recommended').then((r) => setRecs(r.data.jobs)); }, []);

  const withdraw = async (id) => {
    if (!window.confirm('Withdraw this application?')) return;
    try { await api.delete(`/applications/${id}`); toast.success('Application withdrawn'); load(); }
    catch (e) { toast.error(errMsg(e)); }
  };

  const count = (s) => apps?.filter((a) => a.status === s).length ?? 0;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-extrabold">Welcome back, {user.name.split(' ')[0]}</h1>
        {!user.resume?.filename && (
          <p className="mt-2 rounded bg-amber-50 p-3 text-sm text-amber-900">
            You have no resume on file, so you cannot apply yet. <Link className="font-semibold underline" to="/profile">Upload one</Link>.
          </p>
        )}
      </div>

      {apps && (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {[['Total applied', apps.length], ['In review', count('under_review') + count('applied')], ['Shortlisted / interview', count('shortlisted') + count('interview')], ['Offers', count('offered')]].map(([l, v]) => (
            <div key={l} className="panel p-4"><p className="text-2xl font-extrabold">{v}</p><p className="text-sm text-ink/60">{l}</p></div>
          ))}
        </div>
      )}

      <section>
        <h2 className="mb-3 text-lg font-bold">Your applications</h2>
        {!apps ? <Spinner /> : apps.length === 0 ? (
          <EmptyState title="No applications yet" text="Search for roles and apply. Status changes show up here instantly." action={<Link to="/" className="btn-primary">Find jobs</Link>} />
        ) : (
          <div className="panel overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-ink/10 text-ink/60">
                <tr><th className="p-3">Job</th><th className="p-3">Match</th><th className="p-3">Status</th><th className="p-3">Last update</th><th className="p-3" /></tr>
              </thead>
              <tbody>
                {apps.map((a) => (
                  <tr key={a._id} className="border-b border-ink/5 last:border-0">
                    <td className="p-3">
                      <Link className="font-semibold hover:underline" to={`/jobs/${a.job?._id}`}>{a.job?.title ?? 'Removed job'}</Link>
                      <p className="text-xs text-ink/60">{a.job?.company}</p>
                    </td>
                    <td className="p-3 font-semibold">{a.matchScore}%</td>
                    <td className="p-3"><StatusBadge status={a.status} /></td>
                    <td className="p-3 text-ink/70">{formatDate(a.updatedAt)}</td>
                    <td className="p-3 text-right">
                      {!['withdrawn', 'rejected', 'offered'].includes(a.status) && (
                        <button className="btn-danger" onClick={() => withdraw(a._id)}>Withdraw</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-1 text-lg font-bold">Best matches for your skills</h2>
        <p className="mb-3 text-sm text-ink/60">Ranked by skill overlap, experience fit and location. Keep your skills up to date in your profile.</p>
        {!recs ? <Spinner /> : <div className="grid gap-3 md:grid-cols-2">{recs.map((j) => <JobCard key={j._id} job={j} />)}</div>}
      </section>
    </div>
  );
}
