import { Link } from 'react-router-dom';
import { formatSalary, formatExp, timeAgo } from '../utils/format';

export default function JobCard({ job }) {
  const score = job.match?.score;
  return (
    <Link to={`/jobs/${job._id}`} className="panel block p-5 transition-colors hover:border-pine">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h3 className="truncate text-base font-bold">{job.title}</h3>
          <p className="text-sm text-ink/70">{job.company} · {job.location}</p>
        </div>
        {score !== undefined && (
          <div className="shrink-0 text-right">
            <p className="text-xl font-extrabold text-pine">{score}%</p>
            <p className="text-xs text-ink/55">skill match</p>
          </div>
        )}
      </div>
      <p className="mt-3 text-sm font-semibold">{formatSalary(job.salaryMin, job.salaryMax)}</p>
      <p className="text-xs text-ink/60">
        {formatExp(job.experienceMin, job.experienceMax)} · {job.jobType} · {job.workMode} · {timeAgo(job.createdAt)}
      </p>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {job.skills.slice(0, 6).map((s) => (
          <span key={s} className="rounded bg-pine-tint px-2 py-0.5 text-xs font-medium text-pine-dark">{s}</span>
        ))}
      </div>
    </Link>
  );
}
