# Practicum Portal

An OJT / practicum management system: admin, professor, student, and
supervisor roles, invitation-locked signups, geofenced attendance
check-in, report submission with review, and scoped announcements.

## Stack

- **Frontend:** Vite 8 + React 19 + TypeScript, Tailwind CSS 4,
  react-router-dom 7, Lucide icons
- **Backend:** Node.js + Express 5 + TypeScript (runs with `tsx` in dev,
  serverless on Vercel)
- Clerk — authentication and invitations
- MongoDB + Mongoose 9
- Google Maps JavaScript API — geofenced attendance
- Vercel Blob — report file storage

## Layout

```
src/           React SPA (client)
server/        Express app, models, routes, lib (Node)
api/index.ts   Vercel serverless entrypoint for the Express app
```

## How the roles work

- **Admin** invites professors and grants/revokes their ability to
  invite students (`canInviteStudents` on the User model).
- **Professor** invites students. Each invitation embeds the
  professor's own `User._id` in Clerk's `publicMetadata`. The Clerk
  webhook (`/api/webhooks/clerk`) reads that metadata — never anything
  the client submits at signup — to create the student's MongoDB
  record with `professorId` already set. There is no code path that
  lets a student pick or change their professor after that.
- **Student** checks in/out at their assigned site, submits reports,
  and reads announcements scoped to their professor.
- **Supervisor** oversees one or more sites, reviews attendance for
  students there, and (stubbed) submits evaluations.

## Setup

1. `npm install`
2. Copy `.env.example` to `.env` and fill in (see below).
3. Create a Clerk webhook pointing at `/api/webhooks/clerk`, subscribed
   to `user.created`, `user.updated`, `user.deleted`, and
   `invitation.accepted`.
4. `npm run dev` — starts the API on `:3001` and Vite on `:5173`
   (Vite proxies `/api` to the API).

### Environment variables

| Variable                    | Purpose                                             |
| --------------------------- | --------------------------------------------------- |
| `VITE_CLERK_PUBLISHABLE_KEY`| Clerk frontend key                                  |
| `CLERK_SECRET_KEY`          | Clerk backend key                                   |
| `CLERK_WEBHOOK_SECRET`      | Webhook signing secret (svix)                       |
| `MONGODB_URI`               | MongoDB connection string                          |
| `VITE_APP_URL`              | App origin; used for invitation redirect URLs       |
| `VITE_GOOGLE_MAPS_API_KEY`  | Maps JavaScript API key (restrict to your domain)   |
| `BLOB_READ_WRITE_TOKEN`     | Vercel Blob token; required for report uploads      |

## Deploying to Vercel

- Set the env vars above in the Vercel project dashboard.
- Add a **Vercel Blob Store** to the project so `BLOB_READ_WRITE_TOKEN`
  is populated automatically.
- Deploy the repo; Vercel builds with `npm run build` and serves the
  SPA from `dist`. `vercel.json` routes `/api/(.*)` to the Express
  serverless function and everything else to the SPA.

Notes for the Vercel environment:

- File uploads are capped at **4 MB** to stay under Vercel's serverless
  request body limit.
- Report uploads require `BLOB_READ_WRITE_TOKEN`; without it the upload
  endpoint returns a clear error instead of silently failing.
- The serverless function opens a single cached MongoDB connection
  (`server/db.ts`) so cold starts reuse it across invocations.

## Scripts

- `npm run dev` — API + web concurrently
- `npm run dev:api` — Express API only (tsx watch)
- `npm run dev:web` — Vite only
- `npm run typecheck` — client + server TS checks
- `npm run build` — typecheck + Vite production build
- `npm start` — run the API from `server/index.ts`

## Security notes

- Every API route re-checks the actor's role server-side against
  MongoDB — the Clerk session only proves identity, not permission.
- Signup never lets a client choose its own role or professor; both
  come only from a verified, still-pending `Invitation` record.
- Attendance geofencing is re-validated server-side from the site's
  stored coordinates; the client's map view is for the student's own
  feedback, not the source of truth. Low-accuracy GPS fixes and
  out-of-fence check-ins are recorded rather than silently accepted,
  and flagged for the professor/supervisor to review.
- Uploads are size-limited server-side (4 MB) in `/api/reports/upload`.
- Clerk webhook payloads are verified with `svix` before being
  trusted.

## Suggested next features

- Push/email notifications for announcements, report reviews, and
  flagged attendance
- Weekly/period hour-requirement tracking with automatic progress bar
  toward the practicum's required total hours
- Exportable attendance/report summaries (CSV or PDF) per student, for
  academic records
- Photo capture at check-in (in addition to geolocation) for stronger
  verification
- Site-level shift schedules (expected time windows), with late/absent
  detection
- In-app messaging thread per report, instead of a single feedback
  field
- Audit log of admin actions (who granted invite rights, who created a
  site, etc.)