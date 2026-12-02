import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

export const ROLES = ['seeker', 'recruiter', 'admin'];

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, minlength: 6, select: false },
    role: { type: String, enum: ROLES, default: 'seeker' },
    headline: { type: String, trim: true, maxlength: 120, default: '' },
    location: { type: String, trim: true, default: '' },
    skills: { type: [String], default: [] },
    experienceYears: { type: Number, min: 0, max: 50, default: 0 },
    company: { type: String, trim: true, default: '' }, // recruiters
    resume: {
      originalName: String,
      filename: String,
      uploadedAt: Date,
    },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

userSchema.methods.matchPassword = function (plain) {
  return bcrypt.compare(plain, this.password);
};

export default mongoose.model('User', userSchema);
