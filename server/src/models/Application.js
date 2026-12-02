import mongoose from 'mongoose';

export const STATUSES = [
  'applied',
  'under_review',
  'shortlisted',
  'interview',
  'offered',
  'rejected',
  'withdrawn',
];

const applicationSchema = new mongoose.Schema(
  {
    job: { type: mongoose.Schema.Types.ObjectId, ref: 'Job', required: true },
    applicant: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    coverLetter: { type: String, maxlength: 3000, default: '' },
    status: { type: String, enum: STATUSES, default: 'applied' },
    matchScore: { type: Number, min: 0, max: 100, default: 0 },
    history: [
      {
        status: { type: String, enum: STATUSES },
        note: { type: String, default: '' },
        at: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

// One application per job per applicant
applicationSchema.index({ job: 1, applicant: 1 }, { unique: true });

export default mongoose.model('Application', applicationSchema);
