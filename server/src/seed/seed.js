import 'dotenv/config';
import connectDB from '../config/db.js';
import mongoose from 'mongoose';
import User from '../models/User.js';
import Job from '../models/Job.js';
import Application from '../models/Application.js';

const PASSWORD = 'Password@123';

const recruiters = [
  { name: 'Aarav Kulkarni', email: 'recruiter1@careerhub.dev', company: 'Nimbus Labs' },
  { name: 'Sneha Joshi', email: 'recruiter2@careerhub.dev', company: 'Kothrud Digital' },
];

const seekers = [
  { name: 'Rohan Patil', email: 'seeker1@careerhub.dev', headline: 'MERN developer, 1 year experience', location: 'Pune', experienceYears: 1,
    skills: ['HTML', 'CSS', 'JavaScript', 'React.js', 'Node.js', 'Express.js', 'MongoDB', 'REST APIs', 'Git'] },
  { name: 'Priya Deshmukh', email: 'seeker2@careerhub.dev', headline: 'Fresher, full stack web', location: 'Pune', experienceYears: 0,
    skills: ['HTML', 'CSS', 'JavaScript', 'React.js', 'MySQL', 'Python'] },
  { name: 'Karan Shah', email: 'seeker3@careerhub.dev', headline: 'Backend developer', location: 'Mumbai', experienceYears: 3,
    skills: ['Node.js', 'Express.js', 'MongoDB', 'PostgreSQL', 'Docker', 'AWS'] },
];

const jobTemplates = [
  ['Junior MERN Stack Developer', 'Hinjewadi, Pune', 'hybrid', 0, 2, 300000, 480000, ['React.js', 'Node.js', 'Express.js', 'MongoDB', 'REST APIs', 'Git']],
  ['React.js Developer', 'Baner, Pune', 'onsite', 1, 3, 400000, 700000, ['React.js', 'JavaScript', 'HTML', 'CSS', 'Redux']],
  ['Node.js Backend Developer', 'Remote (India)', 'remote', 1, 4, 500000, 900000, ['Node.js', 'Express.js', 'MongoDB', 'REST APIs', 'Docker']],
  ['Full Stack Developer (Fresher)', 'Kothrud, Pune', 'onsite', 0, 1, 250000, 400000, ['HTML', 'CSS', 'JavaScript', 'React.js', 'MySQL']],
  ['Software Developer', 'Magarpatta, Pune', 'hybrid', 0, 2, 350000, 550000, ['JavaScript', 'Python', 'MySQL', 'Git']],
  ['Senior Full Stack Engineer', 'Pune', 'hybrid', 4, 8, 1400000, 2200000, ['React.js', 'Node.js', 'AWS', 'TypeScript', 'MongoDB']],
  ['Frontend Developer Intern', 'Remote (India)', 'remote', 0, 0, 120000, 180000, ['HTML', 'CSS', 'JavaScript', 'React.js']],
  ['Python Developer', 'Viman Nagar, Pune', 'onsite', 1, 3, 450000, 750000, ['Python', 'Django', 'MySQL', 'REST APIs']],
];

async function run() {
  await connectDB();
  await Promise.all([User.deleteMany({}), Job.deleteMany({}), Application.deleteMany({})]);
  if (process.argv.includes('--destroy')) { console.log('Data destroyed'); return; }

  const admin = await User.create({ name: 'Site Admin', email: 'admin@careerhub.dev', password: PASSWORD, role: 'admin' });
  const recs = await Promise.all(recruiters.map((r) => User.create({ ...r, password: PASSWORD, role: 'recruiter' })));
  const seeks = await Promise.all(seekers.map((s) => User.create({ ...s, password: PASSWORD, role: 'seeker' })));

  const jobs = await Job.insertMany(jobTemplates.map((t, i) => {
    const rec = recs[i % recs.length];
    return {
      title: t[0], company: rec.company, location: t[1], workMode: t[2],
      jobType: t[0].includes('Intern') ? 'internship' : 'full-time',
      experienceMin: t[3], experienceMax: t[4], salaryMin: t[5], salaryMax: t[6], skills: t[7],
      description: `${rec.company} is hiring a ${t[0]}. You will build and ship features end-to-end, review code with the team, and own small modules from design to deployment. Strong fundamentals and a habit of writing clean, tested code are expected.`,
      postedBy: rec._id, views: Math.floor(Math.random() * 120),
      createdAt: new Date(Date.now() - i * 4 * 86400000),
    };
  }));

  const statuses = ['applied', 'under_review', 'shortlisted', 'interview', 'rejected'];
  const apps = [];
  seeks.slice(0, 2).forEach((s, si) => jobs.slice(0, 5).forEach((j, ji) => {
    const status = statuses[(si + ji) % statuses.length];
    apps.push({ job: j._id, applicant: s._id, status, matchScore: 55 + ((si * 7 + ji * 9) % 40),
      history: [{ status: 'applied', note: 'Application submitted' }, ...(status !== 'applied' ? [{ status }] : [])],
      createdAt: new Date(Date.now() - (ji + si) * 6 * 86400000) });
  }));
  await Application.insertMany(apps);

  console.log('Seed complete. All accounts use password:', PASSWORD);
  console.log('  admin      admin@careerhub.dev');
  console.log('  recruiter  recruiter1@careerhub.dev, recruiter2@careerhub.dev');
  console.log('  seeker     seeker1@careerhub.dev, seeker2@careerhub.dev, seeker3@careerhub.dev');
}

run().catch((e) => { console.error(e); process.exitCode = 1; }).finally(() => mongoose.disconnect());
