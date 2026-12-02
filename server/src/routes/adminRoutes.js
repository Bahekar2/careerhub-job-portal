import { Router } from 'express';
import { protect, authorize } from '../middleware/auth.js';
import { listUsers, toggleUser, deleteUser, listAllJobs } from '../controllers/adminController.js';

const r = Router();
r.use(protect, authorize('admin'));
r.get('/users', listUsers);
r.patch('/users/:id/toggle', toggleUser);
r.delete('/users/:id', deleteUser);
r.get('/jobs', listAllJobs);
export default r;
