import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../api/client';
import StatusBadge from '../components/StatusBadge';
import Spinner from '../components/Spinner';
import EmptyState from '../components/EmptyState';
import { useLiveUpdates } from '../context/SocketContext';
import { STATUS_LABELS, errMsg, formatDate } from '../utils/format';

const SETTABLE = ['applied', 'under_review', 'shortlisted', 'interview', 'offered', 'rejected'];

export default function Applicants() {
  const { id } = useParams();
  const { tick } = useLiveUpdates();
  const [data, setData] = useState(null);
  const [notes, setNotes] = useState({});

  const load = useCallback(() => {
    api.get(`/applications/job/${id}`).then((r) => setData(r.data)).catch((e) => toast.error(errMsg(e)));
  }, [id]);
  useEffect(load, [load, tick]);

  const changeStatus = async (app, status) => {
    try {
      await api.patch(`/applications/${app._id}/status`, { status, note: notes[app._id] || '' });
      toast.success(`Moved to ${STATUS_LABELS[status]}. The applicant was notified.`);
      setNotes((n) => ({ ...n, [app._id]: '' }));
      load();
    } catch (e) { toast.error(errMsg(e)); }
  };

  const downloadResume = async (user) => {
    try {
      const res = await api.get(`/auth/resume/${user._id}`, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      Object.assign(document.createElement('a'), { href: url, download: user.resume.originalName }).click();
      URL.revokeObjectURL(url);
    } catch (e) { toast.error(errMsg(e)); }
  };

  if (!data) return <Spinner />;
  return (
    <div className="space-y-5">
      <div>
        <Link to="/recruiter" className="text-sm font-semibold text-pine underline">Back to postings</Link>
        <h1 className="mt-1 text-2xl font-extrabold">Applicants for {data.job.title}</h1>
        <p className="text-sm text-ink/60">Sorted by skill match. Changing a status notifies the applicant instantly.</p>
      </div>
      {data.applications.length === 0 ? <EmptyState title="No applicants yet" text="Share the job link to get applications." /> : (
        <div className="grid gap-3">
          {data.applications.map((a) => (
            <article key={a._id} className="panel p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-bold">{a.applicant.name} <span className="font-normal text-ink/60">· {a.applicant.experienceYears} yrs</span></h2>
                  <p className="text-sm text-ink/70">{a.applicant.headline || a.applicant.email}{a.applicant.location ? ` · ${a.applicant.location}` : ''}</p>
                  <p className="mt-1 text-xs text-ink/55">Applied {formatDate(a.createdAt)}</p>
                </div>
                <div className="text-right">
                  <p className="text-xl font-extrabold text-pine">{a.matchScore}%</p>
                  <StatusBadge status={a.status} />
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {a.applicant.skills.map((s) => <span key={s} className="rounded bg-pine-tint px-2 py-0.5 text-xs text-pine-dark">{s}</span>)}
              </div>
              {a.coverLetter && <p className="mt-3 rounded bg-paper p-3 text-sm">{a.coverLetter}</p>}
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <select className="input w-auto" aria-label="Change status" value={a.status} disabled={a.status === 'withdrawn'}
                  onChange={(e) => changeStatus(a, e.target.value)}>
                  {a.status === 'withdrawn' && <option value="withdrawn">Withdrawn</option>}
                  {SETTABLE.map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
                </select>
                <input className="input min-w-[12rem] flex-1" placeholder="Optional note for the applicant" value={notes[a._id] || ''} onChange={(e) => setNotes({ ...notes, [a._id]: e.target.value })} />
                {a.applicant.resume?.filename && <button className="btn-ghost" onClick={() => downloadResume(a.applicant)}>Download resume</button>}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
