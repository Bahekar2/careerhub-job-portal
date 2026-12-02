import User from '../models/User.js';
import Job from '../models/Job.js';
import Application from '../models/Application.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';

export const listUsers = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.role) filter.role = req.query.role;
  if (req.query.q) filter.$or = [
    { name: new RegExp(req.query.q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') },
    { email: new RegExp(req.query.q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') },
  ];
  const users = await User.find(filter).sort({ createdAt: -1 }).limit(200).lean();
  res.json({ users });
});

export const toggleUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new AppError('User not found', 404);
  if (user.role === 'admin') throw new AppError('Admin accounts cannot be deactivated here', 400);
  user.isActive = !user.isActive;
  await user.save();
  res.json({ user });
});

export const deleteUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new AppError('User not found', 404);
  if (user.role === 'admin') throw new AppError('Admin accounts cannot be deleted', 400);
  const jobIds = await Job.find({ postedBy: user._id }).distinct('_id');
  await Promise.all([
    Application.deleteMany({ $or: [{ applicant: user._id }, { job: { $in: jobIds } }] }),
    Job.deleteMany({ postedBy: user._id }),
    user.deleteOne(),
  ]);
  res.json({ message: 'User and related data deleted' });
});

export const listAllJobs = asyncHandler(async (_req, res) => {
  const jobs = await Job.find().populate('postedBy', 'name email').sort({ createdAt: -1 }).limit(200).lean();
  res.json({ jobs });
});
