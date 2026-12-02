import User from '../models/User.js';
import Job from '../models/Job.js';
import Application from '../models/Application.js';
import asyncHandler from '../utils/asyncHandler.js';

const kv = (rows) => rows.map((r) => ({ name: r._id, value: r.count }));
const monthsBack = (n) => { const d = new Date(); d.setMonth(d.getMonth() - (n - 1), 1); d.setHours(0, 0, 0, 0); return d; };
const byMonth = (field = '$createdAt') => ({ $dateToString: { format: '%Y-%m', date: field } });

// GET /api/analytics — returns a payload shaped for the caller's role
export const analytics = asyncHandler(async (req, res) => {
  const { role, _id } = req.user;

  if (role === 'seeker') {
    const [byStatus, timeline] = await Promise.all([
      Application.aggregate([{ $match: { applicant: _id } }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
      Application.aggregate([
        { $match: { applicant: _id, createdAt: { $gte: monthsBack(6) } } },
        { $group: { _id: byMonth(), count: { $sum: 1 } } }, { $sort: { _id: 1 } },
      ]),
    ]);
    const total = byStatus.reduce((s, r) => s + r.count, 0);
    return res.json({ role, totals: { applications: total }, byStatus: kv(byStatus), timeline: kv(timeline) });
  }

  if (role === 'recruiter') {
    const jobs = await Job.find({ postedBy: _id }).select('title views status').lean();
    const jobIds = jobs.map((j) => j._id);
    const [byStatus, perJob, timeline] = await Promise.all([
      Application.aggregate([{ $match: { job: { $in: jobIds } } }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
      Application.aggregate([{ $match: { job: { $in: jobIds } } }, { $group: { _id: '$job', count: { $sum: 1 } } }]),
      Application.aggregate([
        { $match: { job: { $in: jobIds }, createdAt: { $gte: monthsBack(6) } } },
        { $group: { _id: byMonth(), count: { $sum: 1 } } }, { $sort: { _id: 1 } },
      ]),
    ]);
    const counts = Object.fromEntries(perJob.map((r) => [String(r._id), r.count]));
    return res.json({
      role,
      totals: {
        jobs: jobs.length,
        openJobs: jobs.filter((j) => j.status === 'open').length,
        applications: byStatus.reduce((s, r) => s + r.count, 0),
        views: jobs.reduce((s, j) => s + j.views, 0),
      },
      byStatus: kv(byStatus),
      perJob: jobs.map((j) => ({ name: j.title.slice(0, 22), applications: counts[String(j._id)] || 0, views: j.views })),
      timeline: kv(timeline),
    });
  }

  // admin
  const [users, jobs, applications, usersByRole, appsByStatus, jobsTimeline, topSkills] = await Promise.all([
    User.countDocuments(), Job.countDocuments(), Application.countDocuments(),
    User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]),
    Application.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Job.aggregate([
      { $match: { createdAt: { $gte: monthsBack(6) } } },
      { $group: { _id: byMonth(), count: { $sum: 1 } } }, { $sort: { _id: 1 } },
    ]),
    Job.aggregate([{ $unwind: '$skills' }, { $group: { _id: '$skills', count: { $sum: 1 } } }, { $sort: { count: -1 } }, { $limit: 8 }]),
  ]);
  res.json({
    role,
    totals: { users, jobs, applications },
    usersByRole: kv(usersByRole),
    byStatus: kv(appsByStatus),
    timeline: kv(jobsTimeline),
    topSkills: kv(topSkills),
  });
});
