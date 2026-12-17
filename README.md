# Hajira — Student Attendance

A student-first attendance register built with Next.js 14, Prisma, and PostgreSQL, ready for Vercel deployment.

## Features

- **Attendance page** with a 7-day strip, one-tap Present/Absent, autosave (no Save button), "mark the rest as present" with Undo, and a one-student-at-a-time **Roll call** mode.
- Works offline-tolerant: if the connection drops, marks stay on screen and a "Try again" button sends them.
- Each student keeps an individual subject, weekly lesson schedule, and lesson time. Extra lessons can be recorded on any day.
- **Home** shows today's progress, lessons, students below 75%, and a month calendar.
- **Reports** page: month totals, day-by-day chart, sortable table, CSV download and print.
- Student cards with search, filters and sorting; profiles with call buttons for student and guardian.
- **Help** page explaining the 24-hour rule, shortcuts and how to add the app to a phone's home screen.
- Light and dark themes (no flash on load), responsive layout: sidebar on desktop, top bar and bottom tabs on phones and tablets, installable as a home-screen app.

## Speed notes

- Marks are saved in small batches in the background, so tapping never waits on the database.
- Pages show a loading skeleton immediately while data loads; fonts are self-hosted and the old animations were removed.
- If pages still feel slow, the usual cause is database distance. Use Neon's **pooled** connection string and put the Vercel function region next to your database (for Bangladesh, Singapore is usually closest).

## Upgrade an existing database

Apply the updated Prisma schema and backfill existing student schedules from their former batch settings:

```sh
npx prisma db push
npx prisma migrate deploy
```

The migration preserves attendance records and the old class tables for compatibility. The app's primary interface is student-focused.

## Deploy (Vercel + Neon)

1. Push this folder to a GitHub repository.
2. Create a PostgreSQL database at Neon (or use Vercel Storage) and copy its connection string.
3. Add `DATABASE_URL`, `ADMIN_PASSWORD`, and `AUTH_SECRET` to Vercel's project environment variables.
4. Before deploying an existing database, run the upgrade commands above. For a new database, run `npx prisma db push` once to create the schema.
5. Deploy the project on Vercel.

## Run locally

Create `.env` from `.env.example`, set the required environment variables, then run:

```sh
npm install
npx prisma db push
npx prisma migrate deploy
npm run dev
```

Open http://localhost:3000.

## Attendance rules

Each student's lesson time controls their 24-hour attendance editing window; older profiles keep their former batch time after migration backfill. The server validates attendance updates.
