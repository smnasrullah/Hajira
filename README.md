# Hajira — Personal Attendance Register

Next.js 14 + Prisma + PostgreSQL. Built to deploy on Vercel.

## Upgrading to this version
Run `npx prisma db push` again. It adds the student profile fields and lets a student exist without a class. Your existing data is kept. Then redeploy.

## Upgrading from the first version
Run `npx prisma db push` once more (adds the "class days" column; your data is kept), then redeploy.

## Rules built in
- Each class has regular class days (e.g. Sat, Mon, Wed). Attendance can also be marked on any other day (extra class): use the date picker. The same rules apply: no future days, and locked 24 hours after class start.
- Every student has their own page with a monthly register and a month-by-month count.
- Green = studied, Red = didn't study, Yellow = not yet (default).
- A day opens at 00:00 (Dhaka time) of the class date. Future dates can't be marked.
- It locks 24 hours after the class start time. Enforced on the server.
- Change `LOCK_HOURS` in `lib/time.js` to adjust the window.

## Deploy (Vercel + Neon)
1. Push this folder to a GitHub repo.
2. Create a free Postgres DB at https://neon.tech (or Vercel → Storage → Neon). Copy the connection string.
3. Locally, create `.env` from `.env.example`, then run:
   `npm install` and `npx prisma db push` (creates the tables).
4. On Vercel: Import the repo, then add env vars `DATABASE_URL`, `ADMIN_PASSWORD`, `AUTH_SECRET`. Deploy.

## Run locally
`npm install && npx prisma db push && npm run dev` → http://localhost:3000
