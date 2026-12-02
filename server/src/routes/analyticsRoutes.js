import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import { analytics } from '../controllers/analyticsController.js';

const r = Router();
r.get('/', protect, analytics);
export default r;
