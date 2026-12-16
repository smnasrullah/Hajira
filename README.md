# Hajira — Student Attendance

A student-first attendance register built with Next.js 14, Prisma, and PostgreSQL.

## What it does

- Keeps each student's subject, weekly lesson days, and lesson time on their own profile.
- Records attendance from one searchable roster with per-student status, bulk present, filters, unsaved-change protection, and a save action.
- Shows attendance history, monthly summaries, and a calendar on the dashboard and student profiles.
- Supports light and dark themes, mobile layouts, and print-friendly student reports.
- Keeps historical batch data for compatibility while removing batch-based screens from the primary experience.

## Upgrade an existing database

Apply the updated schema and the data-preserving backfill before deploying:

```sh
npx prisma db push
npx prisma migrate deploy
```

The schema adds student subject/schedule fields and makes the legacy attendance batch link optional. The migration copies each linked batch's subject and schedule into existing student profiles where the newly added fields still have their defaults. Existing attendance records are retained.

## Run locally

```sh
npm install
npx prisma db push
npx prisma migrate deploy
npm run dev
```

Set `DATABASE_URL`, `ADMIN_PASSWORD`, and `AUTH_SECRET` in `.env` first. Open http://localhost:3000.

## Attendance rules

Each student's lesson time controls their 24-hour attendance editing window; older profiles keep their former batch time after the backfill. Attendance changes are validated on the server. New student profiles default to Saturday, Monday, and Wednesday; edit the days and time on the student's profile as needed.