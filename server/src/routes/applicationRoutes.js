import { Router } from 'express';
import { protect, authorize } from '../middleware/auth.js';
import { myApplications, jobApplications, updateStatus, withdraw } from '../controllers/applicationController.js';

const r = Router();
r.use(protect);
r.get('/mine', authorize('seeker'), myApplications);
r.get('/job/:jobId', authorize('recruiter', 'admin'), jobApplications);
r.patch('/:id/status', authorize('recruiter', 'admin'), updateStatus);
r.delete('/:id', authorize('seeker'), withdraw);
export default r;
