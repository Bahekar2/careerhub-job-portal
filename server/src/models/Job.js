import mongoose from 'mongoose';

export const JOB_TYPES = ['full-time', 'part-time', 'internship', 'contract'];
export const WORK_MODES = ['onsite', 'hybrid', 'remote'];

const jobSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    company: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, required: true, maxlength: 6000 },
    location: { type: String, required: true, trim: true },
    jobType: { type: String, enum: JOB_TYPES, default: 'full-time' },
    workMode: { type: String, enum: WORK_MODES, default: 'onsite' },
    experienceMin: { type: Number, min: 0, default: 0 },
    experienceMax: { type: Number, min: 0, default: 2 },
    salaryMin: { type: Number, min: 0, default: 0 }, // INR per year
    salaryMax: { type: Number, min: 0, default: 0 },
    skills: { type: [String], default: [] },
    status: { type: String, enum: ['open', 'closed'], default: 'open' },
    postedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    views: { type: Number, default: 0 },
  },
  { timestamps: true }
);

jobSchema.index({ title: 'text', company: 'text', description: 'text', skills: 'text' });
jobSchema.index({ status: 1, createdAt: -1 });

export default mongoose.model('Job', jobSchema);
