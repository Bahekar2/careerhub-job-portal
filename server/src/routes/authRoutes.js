import { Router } from 'express';
import { body } from 'express-validator';
import validate from '../middleware/validate.js';
import { protect } from '../middleware/auth.js';
import { uploadResume } from '../middleware/upload.js';
import { register, login, me, updateProfile, changePassword, uploadResumeFile, downloadResume } from '../controllers/authController.js';

const r = Router();

r.post('/register',
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('email').isEmail().withMessage('Enter a valid email').normalizeEmail(),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('role').optional().isIn(['seeker', 'recruiter']).withMessage('Invalid role'),
  body('company').if(body('role').equals('recruiter')).trim().notEmpty().withMessage('Company name is required for recruiters'),
  validate, register);

r.post('/login',
  body('email').isEmail().withMessage('Enter a valid email').normalizeEmail(),
  body('password').notEmpty().withMessage('Password is required'),
  validate, login);

r.get('/me', protect, me);
r.put('/profile', protect,
  body('experienceYears').optional().isFloat({ min: 0, max: 50 }).withMessage('Experience must be between 0 and 50'),
  validate, updateProfile);
r.put('/password', protect,
  body('newPassword').isLength({ min: 6 }).withMessage('New password must be at least 6 characters'),
  validate, changePassword);
r.post('/resume', protect, uploadResume, uploadResumeFile);
r.get('/resume/:userId', protect, downloadResume);

export default r;
