import Job from '../models/Job.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { computeMatch } from '../utils/matchScore.js';

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const toSkills = (v) =>
  (Array.isArray(v) ? v : String(v || '').split(',')).map((s) => s.trim()).filter(Boolean);

// GET /api/jobs  — public, with advanced filters, sorting and pagination
export const listJobs = asyncHandler(async (req, res) => {
  const { q, location, jobType, workMode, skills, minExp, maxExp, minSalary, sort = 'newest' } = req.query;
  const page = Math.max(parseInt(req.query.page) || 1, 1);
  const limit = Math.min(parseInt(req.query.limit) || 10, 50);

  const filter = { status: 'open' };
  if (q) filter.$or = ['title', 'company', 'skills'].map((f) => ({ [f]: new RegExp(escapeRegex(q), 'i') }));
  if (location) filter.location = new RegExp(escapeRegex(location), 'i');
  if (jobType) filter.jobType = { $in: String(jobType).split(',') };
  if (workMode) filter.workMode = { $in: String(workMode).split(',') };
  if (skills) filter.skills = { $in: toSkills(skills).map((s) => new RegExp(`^${escapeRegex(s)}$`, 'i')) };
  // "experience I have" filter: show jobs whose required range includes my years
  if (minExp !== undefined && minExp !== '') filter.experienceMin = { $lte: Number(minExp) };
  if (maxExp !== undefined && maxExp !== '') filter.experienceMax = { $gte: Number(maxExp) };
  if (minSalary) filter.salaryMax = { $gte: Number(minSalary) };

  const sortMap = { newest: { createdAt: -1 }, salary: { salaryMax: -1 }, views: { views: -1 } };
  const [jobs, total] = await Promise.all([
    Job.find(filter).sort(sortMap[sort] || sortMap.newest).skip((page - 1) * limit).limit(limit).lean(),
    Job.countDocuments(filter),
  ]);
  res.json({ jobs, page, pages: Math.ceil(total / limit), total });
});

export const getJob = asyncHandler(async (req, res) => {
  const job = await Job.findByIdAndUpdate(req.params.id, { $inc: { views: 1 } }, { new: true })
    .populate('postedBy', 'name company')
    .lean();
  if (!job) throw new AppError('Job not found', 404);
  res.json({ job });
});

export const createJob = asyncHandler(async (req, res) => {
  const body = { ...req.body, skills: toSkills(req.body.skills), postedBy: req.user._id };
  if (req.user.role === 'recruiter' && !body.company) body.company = req.user.company;
  const job = await Job.create(body);
  res.status(201).json({ job });
});

const loadOwnedJob = async (req) => {
  const job = await Job.findById(req.params.id);
  if (!job) throw new AppError('Job not found', 404);
  if (req.user.role !== 'admin' && String(job.postedBy) !== String(req.user._id))
    throw new AppError('You can only manage your own jobs', 403);
  return job;
};

export const updateJob = asyncHandler(async (req, res) => {
  const job = await loadOwnedJob(req);
  const fields = ['title', 'company', 'description', 'location', 'jobType', 'workMode',
    'experienceMin', 'experienceMax', 'salaryMin', 'salaryMax', 'status'];
  fields.forEach((k) => { if (req.body[k] !== undefined) job[k] = req.body[k]; });
  if (req.body.skills !== undefined) job.skills = toSkills(req.body.skills);
  await job.save();
  res.json({ job });
});

export const deleteJob = asyncHandler(async (req, res) => {
  const job = await loadOwnedJob(req);
  await job.deleteOne();
  res.json({ message: 'Job deleted' });
});

export const myJobs = asyncHandler(async (req, res) => {
  const jobs = await Job.find({ postedBy: req.user._id }).sort({ createdAt: -1 }).lean();
  res.json({ jobs });
});

// GET /api/jobs/recommended — jobs ranked by match score for the logged-in seeker
export const recommended = asyncHandler(async (req, res) => {
  const jobs = await Job.find({ status: 'open' }).sort({ createdAt: -1 }).limit(100).lean();
  const ranked = jobs
    .map((j) => ({ ...j, match: computeMatch(j, req.user) }))
    .sort((a, b) => b.match.score - a.match.score)
    .slice(0, 6);
  res.json({ jobs: ranked });
});

// GET /api/jobs/:id/match — explain the score for a specific job
export const jobMatch = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.id).lean();
  if (!job) throw new AppError('Job not found', 404);
  res.json({ match: computeMatch(job, req.user) });
});
