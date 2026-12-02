import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import AppError from '../utils/AppError.js';

export const RESUME_DIR = path.resolve('uploads/resumes');
fs.mkdirSync(RESUME_DIR, { recursive: true });

const ALLOWED = {
  'application/pdf': '.pdf',
  'application/msword': '.doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '.docx',
};

const storage = multer.diskStorage({
  destination: RESUME_DIR,
  // Never trust the client's filename: use a random name + extension derived from MIME type
  filename: (_req, file, cb) =>
    cb(null, `${crypto.randomBytes(16).toString('hex')}${ALLOWED[file.mimetype]}`),
});

export const uploadResume = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (_req, file, cb) =>
    ALLOWED[file.mimetype] ? cb(null, true) : cb(new AppError('Only PDF, DOC or DOCX files are allowed', 400)),
}).single('resume');
