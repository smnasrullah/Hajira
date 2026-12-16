# Hajira — Student Attendance

A student-first attendance register built with Next.js 14, Prisma, and PostgreSQL, ready for Vercel deployment.

## Features

- Each student keeps an individual subject, weekly lesson schedule, and lesson time.
- Searchable attendance roster with status filters, keyboard marking shortcuts, bulk present, and unsaved-change protection.
- Daily calendar with per-student present/absent/unmarked counts and names.
- Monthly attendance reports, student profiles, CSV export, print view, and light/dark themes.
- Responsive layout for desktop and mobile.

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
