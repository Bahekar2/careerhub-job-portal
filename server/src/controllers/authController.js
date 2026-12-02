import jwt from 'jsonwebtoken';
import fs from 'fs';
import path from 'path';
import User from '../models/User.js';
import Application from '../models/Application.js';
import Job from '../models/Job.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { RESUME_DIR } from '../middleware/upload.js';

const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });

const publicUser = (u) => ({
  _id: u._id, name: u.name, email: u.email, role: u.role, headline: u.headline,
  location: u.location, skills: u.skills, experienceYears: u.experienceYears,
  company: u.company, resume: u.resume,
});

const parseSkills = (v) =>
  (Array.isArray(v) ? v : String(v || '').split(','))
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 30);

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, role, company } = req.body;
  // Admins can never self-register; they are created via the seed script.
  const user = await User.create({
    name, email, password,
    role: role === 'recruiter' ? 'recruiter' : 'seeker',
    company: role === 'recruiter' ? company : '',
  });
  res.status(201).json({ token: signToken(user._id), user: publicUser(user) });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.matchPassword(password)))
    throw new AppError('Invalid email or password', 401);
  if (!user.isActive) throw new AppError('This account has been deactivated', 403);
  res.json({ token: signToken(user._id), user: publicUser(user) });
});

export const me = (req, res) => res.json({ user: publicUser(req.user) });

export const updateProfile = asyncHandler(async (req, res) => {
  const allowed = ['name', 'headline', 'location', 'experienceYears', 'company'];
  allowed.forEach((k) => { if (req.body[k] !== undefined) req.user[k] = req.body[k]; });
  if (req.body.skills !== undefined) req.user.skills = parseSkills(req.body.skills);
  await req.user.save();
  res.json({ user: publicUser(req.user) });
});

export const changePassword = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.matchPassword(req.body.currentPassword)))
    throw new AppError('Current password is incorrect', 400);
  user.password = req.body.newPassword;
  await user.save();
  res.json({ message: 'Password updated' });
});

export const uploadResumeFile = asyncHandler(async (req, res) => {
  if (!req.file) throw new AppError('Please choose a file', 400);
  // Remove the previous file so the disk does not fill up
  if (req.user.resume?.filename) fs.promises.unlink(path.join(RESUME_DIR, req.user.resume.filename)).catch(() => {});
  req.user.resume = { originalName: req.file.originalname, filename: req.file.filename, uploadedAt: new Date() };
  await req.user.save();
  res.json({ user: publicUser(req.user) });
});

/**
 * Resumes are private: only the owner, an admin, or a recruiter who received
 * an application from this user for one of their jobs can download it.
 */
export const downloadResume = asyncHandler(async (req, res) => {
  const owner = await User.findById(req.params.userId);
  if (!owner?.resume?.filename) throw new AppError('Resume not found', 404);

  const isOwner = String(owner._id) === String(req.user._id);
  let allowed = isOwner || req.user.role === 'admin';
  if (!allowed && req.user.role === 'recruiter') {
    const jobIds = await Job.find({ postedBy: req.user._id }).distinct('_id');
    allowed = !!(await Application.exists({ applicant: owner._id, job: { $in: jobIds } }));
  }
  if (!allowed) throw new AppError('You do not have permission to view this resume', 403);

  res.download(path.join(RESUME_DIR, owner.resume.filename), owner.resume.originalName);
});
