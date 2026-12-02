import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../api/client';
import AnalyticsPanel from '../components/AnalyticsPanel';
import Spinner from '../components/Spinner';
import { errMsg, formatDate } from '../utils/format';

function Users() {
  const [users, setUsers] = useState(null);
  const [q, setQ] = useState('');
  const [role, setRole] = useState('');
  const load = useCallback(() => {
    api.get('/admin/users', { params: { q, role } }).then((r) => setUsers(r.data.users));
  }, [q, role]);
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);

  const toggle = async (u) => {
    try { await api.patch(`/admin/users/${u._id}/toggle`); toast.success(u.isActive ? 'User deactivated' : 'User activated'); load(); }
    catch (e) { toast.error(errMsg(e)); }
  };
  const remove = async (u) => {
    if (!window.confirm(`Delete ${u.name} and all their jobs and applications?`)) return;
    try { await api.delete(`/admin/users/${u._id}`); toast.success('User deleted'); load(); }
    catch (e) { toast.error(errMsg(e)); }
  };

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <input className="input max-w-xs" placeholder="Search name or email" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search users" />
        <select className="input w-auto" value={role} onChange={(e) => setRole(e.target.value)} aria-label="Filter by role">
          <option value="">All roles</option><option value="seeker">Seekers</option><option value="recruiter">Recruiters</option><option value="admin">Admins</option>
        </select>
      </div>
      {!users ? <Spinner /> : (
        <div className="panel overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-ink/10 text-ink/60"><tr><th className="p-3">Name</th><th className="p-3">Role</th><th className="p-3">Joined</th><th className="p-3">Status</th><th className="p-3" /></tr></thead>
            <tbody>
              {users.map((u) => (
                <tr key={u._id} className="border-b border-ink/5 last:border-0">
                  <td className="p-3"><p className="font-semibold">{u.name}</p><p className="text-xs text-ink/60">{u.email}</p></td>
                  <td className="p-3">{u.role}</td>
                  <td className="p-3 text-ink/70">{formatDate(u.createdAt)}</td>
                  <td className="p-3">{u.isActive ? 'Active' : 'Deactivated'}</td>
                  <td className="space-x-2 p-3 text-right">
                    {u.role !== 'admin' && <>
                      <button className="btn-ghost" onClick={() => toggle(u)}>{u.isActive ? 'Deactivate' : 'Activate'}</button>
                      <button className="btn-danger" onClick={() => remove(u)}>Delete</button>
                    </>}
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

function AllJobs() {
  const [jobs, setJobs] = useState(null);
  const load = useCallback(() => { api.get('/admin/jobs').then((r) => setJobs(r.data.jobs)); }, []);
  useEffect(load, [load]);
  const remove = async (j) => {
    if (!window.confirm(`Remove "${j.title}"?`)) return;
    try { await api.delete(`/jobs/${j._id}`); toast.success('Job removed'); load(); } catch (e) { toast.error(errMsg(e)); }
  };
  if (!jobs) return <Spinner />;
  return (
    <div className="panel overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-ink/10 text-ink/60"><tr><th className="p-3">Job</th><th className="p-3">Posted by</th><th className="p-3">Status</th><th className="p-3" /></tr></thead>
        <tbody>
          {jobs.map((j) => (
            <tr key={j._id} className="border-b border-ink/5 last:border-0">
              <td className="p-3"><Link className="font-semibold hover:underline" to={`/jobs/${j._id}`}>{j.title}</Link><p className="text-xs text-ink/60">{j.company}</p></td>
              <td className="p-3">{j.postedBy?.name}</td><td className="p-3">{j.status}</td>
              <td className="p-3 text-right"><button className="btn-danger" onClick={() => remove(j)}>Remove</button></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function AdminDashboard() {
  const [tab, setTab] = useState('overview');
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold">Admin</h1>
      <div className="flex gap-1 border-b border-ink/10" role="tablist">
        {[['overview', 'Overview'], ['users', 'Users'], ['jobs', 'All jobs']].map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
            className={`-mb-px border-b-2 px-4 py-2 text-sm font-semibold ${tab === k ? 'border-pine text-pine-dark' : 'border-transparent text-ink/60'}`}>{l}</button>
        ))}
      </div>
      {tab === 'overview' && <AnalyticsPanel />}
      {tab === 'users' && <Users />}
      {tab === 'jobs' && <AllJobs />}
    </div>
  );
}
