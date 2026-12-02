import Application, { STATUSES } from '../models/Application.js';
import Job from '../models/Job.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { computeMatch } from '../utils/matchScore.js';
import { emitToUser } from '../utils/socket.js';

// POST /api/jobs/:jobId/apply  (seeker)
export const apply = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.jobId);
  if (!job || job.status !== 'open') throw new AppError('This job is not accepting applications', 400);
  if (!req.user.resume?.filename) throw new AppError('Upload your resume in your profile before applying', 400);

  const exists = await Application.exists({ job: job._id, applicant: req.user._id });
  if (exists) throw new AppError('You have already applied to this job', 409);

  const application = await Application.create({
    job: job._id,
    applicant: req.user._id,
    coverLetter: req.body.coverLetter || '',
    matchScore: computeMatch(job, req.user).score,
    history: [{ status: 'applied', note: 'Application submitted' }],
  });

  // Real-time: tell the recruiter a new application arrived
  emitToUser(job.postedBy, 'application:new', {
    applicationId: application._id,
    jobTitle: job.title,
    applicant: req.user.name,
  });
  res.status(201).json({ application });
});

// GET /api/applications/mine  (seeker)
export const myApplications = asyncHandler(async (req, res) => {
  const applications = await Application.find({ applicant: req.user._id })
    .populate('job', 'title company location status')
    .sort({ updatedAt: -1 })
    .lean();
  res.json({ applications });
});

// GET /api/applications/job/:jobId  (recruiter who owns the job, or admin)
export const jobApplications = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.jobId).lean();
  if (!job) throw new AppError('Job not found', 404);
  if (req.user.role !== 'admin' && String(job.postedBy) !== String(req.user._id))
    throw new AppError('You can only view applicants for your own jobs', 403);

  const applications = await Application.find({ job: job._id })
    .populate('applicant', 'name email headline skills experienceYears location resume')
    .sort({ matchScore: -1 })
    .lean();
  res.json({ job, applications });
});

// PATCH /api/applications/:id/status  (recruiter who owns the job, or admin)
export const updateStatus = asyncHandler(async (req, res) => {
  const { status, note = '' } = req.body;
  if (!STATUSES.includes(status) || status === 'withdrawn') throw new AppError('Invalid status', 400);

  const application = await Application.findById(req.params.id).populate('job', 'title postedBy');
  if (!application) throw new AppError('Application not found', 404);
  if (req.user.role !== 'admin' && String(application.job.postedBy) !== String(req.user._id))
    throw new AppError('You can only update applications for your own jobs', 403);

  application.status = status;
  application.history.push({ status, note });
  await application.save();

  // Real-time: push the status change to the applicant instantly
  emitToUser(application.applicant, 'application:status', {
    applicationId: application._id,
    status,
    jobTitle: application.job.title,
    note,
  });
  res.json({ application });
});

// DELETE /api/applications/:id  (seeker withdraws, keeps history as "withdrawn")
export const withdraw = asyncHandler(async (req, res) => {
  const application = await Application.findOne({ _id: req.params.id, applicant: req.user._id });
  if (!application) throw new AppError('Application not found', 404);
  if (['offered', 'rejected'].includes(application.status))
    throw new AppError('This application is already closed', 400);
  application.status = 'withdrawn';
  application.history.push({ status: 'withdrawn', note: 'Withdrawn by applicant' });
  await application.save();
  res.json({ application });
});
