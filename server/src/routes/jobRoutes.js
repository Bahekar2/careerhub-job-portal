import { Router } from 'express';
import { body } from 'express-validator';
import validate from '../middleware/validate.js';
import { protect, authorize } from '../middleware/auth.js';
import { listJobs, getJob, createJob, updateJob, deleteJob, myJobs, recommended, jobMatch } from '../controllers/jobController.js';
import { apply } from '../controllers/applicationController.js';

const r = Router();

const jobRules = [
  body('title').trim().notEmpty().withMessage('Job title is required'),
  body('description').trim().isLength({ min: 30 }).withMessage('Description must be at least 30 characters'),
  body('location').trim().notEmpty().withMessage('Location is required'),
  body('jobType').optional().isIn(['full-time', 'part-time', 'internship', 'contract']).withMessage('Invalid job type'),
  body('workMode').optional().isIn(['onsite', 'hybrid', 'remote']).withMessage('Invalid work mode'),
  body('experienceMin').optional().isFloat({ min: 0 }).withMessage('Minimum experience must be 0 or more'),
  body('experienceMax').optional().isFloat({ min: 0 }).withMessage('Maximum experience must be 0 or more')
    .custom((v, { req }) => Number(v) >= Number(req.body.experienceMin || 0)).withMessage('Max experience cannot be below min'),
  body('salaryMax').optional().isFloat({ min: 0 }).withMessage('Salary must be 0 or more')
    .custom((v, { req }) => Number(v) >= Number(req.body.salaryMin || 0)).withMessage('Max salary cannot be below min'),
];

r.get('/', listJobs);
r.get('/mine', protect, authorize('recruiter', 'admin'), myJobs);
r.get('/recommended', protect, authorize('seeker'), recommended);
r.get('/:id', getJob);
r.get('/:id/match', protect, authorize('seeker'), jobMatch);
r.post('/', protect, authorize('recruiter', 'admin'), jobRules, validate, createJob);
r.put('/:id', protect, authorize('recruiter', 'admin'), jobRules, validate, updateJob);
r.delete('/:id', protect, authorize('recruiter', 'admin'), deleteJob);
r.post('/:jobId/apply', protect, authorize('seeker'), apply);

export default r;
