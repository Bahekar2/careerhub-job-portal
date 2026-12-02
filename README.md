# CareerHub: AI-Powered Job Portal & Career Management System

A full-stack MERN application where **job seekers** search and apply for jobs and track applications, **recruiters** post jobs and move candidates through a hiring pipeline, and **admins** moderate the platform. Status changes reach applicants **in real time** over WebSockets.

> **"AI-powered" explained honestly:** the match score is a deterministic, explainable rule-based engine (70% skill overlap, 20% experience fit, 10% location fit), not a machine-learning model. See [Extending with a real LLM](#extending-with-a-real-llm).

## Features

| # | Feature | Where |
|---|---------|-------|
| 1 | Responsive UI (Tailwind CSS) | `client/src` |
| 2 | Registration and login (JWT + bcrypt) | `authController`, `Login.jsx`, `Register.jsx` |
| 3 | Seeker, recruiter and admin dashboards | `SeekerDashboard`, `RecruiterDashboard`, `AdminDashboard` |
| 4 | Job posting and search | `jobController`, `JobForm`, `Jobs` |
| 5 | Resume upload (PDF/DOC/DOCX, 2 MB, private download) | `upload.js`, `Profile.jsx` |
| 6 | Application tracking with status history | `Application` model, `SeekerDashboard` |
| 7 | Advanced search: text, location, type, mode, skills, experience, salary, sort, pagination (filters live in the URL) | `listJobs`, `Jobs.jsx` |
| 8 | Admin dashboard: manage users and jobs, platform analytics | `adminController` |
| 9 | Role-based access control | `middleware/auth.js`, `ProtectedRoute.jsx` |
| 10 | Real-time status updates (Socket.IO, JWT-authenticated) | `utils/socket.js`, `SocketContext.jsx` |
| 11 | Analytics dashboard (Recharts), data shaped per role | `analyticsController`, `AnalyticsPanel.jsx` |
| 12 | Secure APIs: helmet, CORS allow-list, rate limiting, NoSQL-injection sanitising, input validation, ownership checks | `app.js`, route files |
| + | Match score and "best matches" recommendations | `utils/matchScore.js` |

## Architecture

```
┌───────────────────────┐   HTTPS (REST, JWT in Authorization header)   ┌──────────────────────────┐
│  React SPA (Vite)     │ ────────────────────────────────────────────▶ │  Express API             │
│  Tailwind, Recharts   │                                               │  routes → validators →   │
│  Context: Auth,Socket │ ◀──────────────── WebSocket ───────────────── │  controllers → models    │
└───────────────────────┘      Socket.IO (token in handshake)           │  + Socket.IO server      │
        Vercel                                                         └────────────┬─────────────┘
                                                                          Render    │ Mongoose
                                                                                    ▼
                                                                          MongoDB Atlas
```

**Request flow:** route → `protect` (verifies JWT, loads user) → `authorize(roles)` → express-validator rules → `validate` → controller → Mongoose → JSON. Any thrown error reaches one central `errorHandler`.

**Real-time flow:** the client opens one socket after login, sending its JWT. The server verifies it and joins the socket to a private room `user:<id>`. When a recruiter calls `PATCH /api/applications/:id/status`, the controller saves the change and emits `application:status` to the applicant's room. The client shows a toast and bumps a `tick` counter that dashboards depend on, so they refetch immediately.

**Data model**

- `User`: name, email, hashed password, role (`seeker | recruiter | admin`), skills, experience, resume metadata, `isActive`
- `Job`: title, company, description, location, type, work mode, experience range, salary range (INR/year), skills, status, `postedBy`, views
- `Application`: job, applicant, cover note, status, match score, `history[]`. A unique index on `(job, applicant)` prevents duplicate applications.

**Security decisions**

- Passwords hashed with bcrypt (12 rounds); never returned by queries (`select: false`).
- Admins cannot self-register; the role field is whitelisted on signup.
- Recruiters can only edit, delete or view applicants for jobs they own. Ownership is checked server-side.
- Resumes are **not** served statically. `GET /api/auth/resume/:userId` allows only the owner, an admin, or a recruiter who received an application from that user. Filenames are random, and the type is checked against an allow-list.
- Login is rate limited; all `/api` calls are rate limited; `express-mongo-sanitize` strips `$` operators from input; search terms are regex-escaped.

## Folder structure

```
careerhub/
├── README.md
├── render.yaml              # Render blueprint for the API
├── server/
│   ├── .env.example
│   ├── package.json
│   └── src/
│       ├── server.js        # http server + Socket.IO bootstrap
│       ├── app.js           # middleware stack and route mounting
│       ├── config/db.js
│       ├── models/          # User, Job, Application
│       ├── controllers/     # auth, job, application, admin, analytics
│       ├── routes/
│       ├── middleware/      # auth (protect/authorize), validate, upload, error
│       ├── utils/           # matchScore, socket, AppError, asyncHandler
│       └── seed/seed.js     # sample data
└── client/
    ├── .env.example
    ├── vercel.json          # SPA rewrite
    └── src/
        ├── api/client.js    # axios + token interceptor
        ├── context/         # AuthContext, SocketContext
        ├── components/      # Navbar, JobCard, AnalyticsPanel, ProtectedRoute, ...
        ├── pages/
        └── utils/
```

## Run it locally

**Requirements:** Node.js 18+, and MongoDB running locally *or* a free MongoDB Atlas cluster.

```bash
# 1. API
cd server
cp .env.example .env        # then edit MONGO_URI and JWT_SECRET
npm install
npm run seed                # loads sample users, jobs and applications
npm run dev                 # http://localhost:5000  (health check: /api/health)

# 2. Client (new terminal)
cd client
npm install
npm run dev                 # http://localhost:5173
```

In development Vite proxies `/api` and `/socket.io` to port 5000, so no client `.env` is needed.

### Sample accounts (created by `npm run seed`)

All passwords: `Password@123`

| Role | Email |
|------|-------|
| Admin | `admin@careerhub.dev` |
| Recruiter | `recruiter1@careerhub.dev`, `recruiter2@careerhub.dev` |
| Seeker | `seeker1@careerhub.dev` (1 yr MERN), `seeker2@careerhub.dev` (fresher), `seeker3@careerhub.dev` (3 yrs) |

`npm run seed:destroy` empties the database. **The seed wipes users, jobs and applications**, so never run it against production data.

### Try the real-time feature

1. Browser A: log in as `seeker1@careerhub.dev` and open **Dashboard**.
2. Browser B (or a private window): log in as `recruiter1@careerhub.dev` → open a job's applicants → change a status.
3. Browser A shows a toast and the table updates without a refresh. (Seeded applications belong to seeker1 and seeker2.)

To test the full apply flow, upload a resume under **Profile & resume** first. Applying requires one.

## API reference

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` · `/login` | public | Create account / get JWT |
| GET | `/api/auth/me` | any user | Current user |
| PUT | `/api/auth/profile` · `/password` | any user | Update profile / password |
| POST | `/api/auth/resume` | any user | Upload resume (multipart, field `resume`) |
| GET | `/api/auth/resume/:userId` | owner, admin, applied-to recruiter | Download resume |
| GET | `/api/jobs` | public | Search. Params: `q, location, jobType, workMode, skills, minExp, maxExp, minSalary, sort, page, limit` |
| GET | `/api/jobs/:id` | public | Job details (increments views) |
| GET | `/api/jobs/recommended` · `/:id/match` | seeker | Ranked matches / explain a score |
| GET | `/api/jobs/mine` | recruiter, admin | Own postings |
| POST · PUT · DELETE | `/api/jobs` · `/api/jobs/:id` | recruiter (owner), admin | Create / update / delete |
| POST | `/api/jobs/:jobId/apply` | seeker | Apply |
| GET | `/api/applications/mine` | seeker | My applications |
| DELETE | `/api/applications/:id` | seeker | Withdraw |
| GET | `/api/applications/job/:jobId` | recruiter (owner), admin | Applicants, best match first |
| PATCH | `/api/applications/:id/status` | recruiter (owner), admin | Change status (emits real-time event) |
| GET | `/api/analytics` | any user | Role-specific chart data |
| GET · PATCH · DELETE | `/api/admin/users`, `/users/:id/toggle`, `/users/:id`, GET `/admin/jobs` | admin | Moderation |

Errors always look like `{ "message": "...", "errors": [{ "field", "message" }] }`.

## Deployment

### 1. Database: MongoDB Atlas
Create a free cluster, add a database user, and under *Network Access* allow `0.0.0.0/0` (Render's free tier has no fixed IP). Copy the connection string.

### 2. API: Render
- Push the repo to GitHub. In Render choose **New → Blueprint** (it reads `render.yaml`), or create a Web Service manually with root directory `server`, build `npm install`, start `npm start`.
- Set `MONGO_URI` (Atlas string) and `CLIENT_URL` (your Vercel URL; separate several with commas). `JWT_SECRET` is generated for you.
- Optional: run `npm run seed` once from a local machine with `MONGO_URI` pointing to Atlas to load demo data.

### 3. Client: Vercel
- Import the repo, set **Root Directory** to `client`, framework **Vite**.
- Add the environment variable `VITE_API_URL = https://<your-render-service>.onrender.com/api`.
- Deploy, then put the Vercel URL into Render's `CLIENT_URL` and redeploy the API. `client/vercel.json` makes deep links such as `/jobs/123` work.

### Known limitations (read before showing this to employers)
- **Resume storage is local disk.** Render's free tier has an ephemeral filesystem, so uploaded resumes disappear on redeploy or restart. For a real deployment, swap `middleware/upload.js` for Cloudinary or S3 (memory storage plus an upload call). Say so in interviews; it shows you understand the trade-off.
- Render's free tier sleeps after inactivity, so the first request can take about 30 seconds.
- A withdrawn application cannot be resubmitted (the unique index blocks it); this is a product decision you can change.
- There are no automated tests yet. Good next steps: Jest + Supertest for the API, and React Testing Library for forms.

## Extending with a real LLM

`utils/matchScore.js` is the single place that scores a candidate against a job. To make the "AI" real, you could:
1. Extract text from uploaded PDFs (`pdf-parse`) and send the resume plus job description to an LLM API to get structured skills and a written fit summary.
2. Or compute embeddings for jobs and resumes and rank by cosine similarity.

Keep the rule-based score as a fallback and cache results on the `Application` document so you pay for each comparison once.

## Resume bullets you can honestly use

- Built a role-based MERN job portal (seeker, recruiter, admin) with JWT auth, bcrypt hashing, and ownership-checked REST APIs.
- Implemented real-time application status updates with authenticated Socket.IO rooms.
- Designed MongoDB schemas and aggregation pipelines powering Recharts analytics dashboards.
- Added a rule-based candidate–job match engine and private, permission-checked resume downloads.
- Deployed the API on Render and the React client on Vercel with MongoDB Atlas.
