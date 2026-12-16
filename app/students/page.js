import Link from "next/link";
import { db } from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { todayStr, sessionDates, summarize, studentFrom, shiftMonth, monthLabel, DAYS, parseDays } from "@/lib/time";
import { createStudent } from "../actions";
import StudentFields from "@/components/StudentFields";
import StudentDirectory from "@/components/StudentDirectory";

export const dynamic = "force-dynamic";

export default async function StudentsPage({ searchParams }) {
  requireAuth();
  const today = todayStr();
  const month = /^\d{4}-\d{2}$/.test(searchParams?.month || "") ? searchParams.month : today.slice(0, 7);
  const students = await db.student.findMany({ orderBy: { name: "asc" }, include: { batch: true, attendance: { where: { date: { startsWith: month } } } } });
  const rows = students.map((student) => {
    const days = student.days || student.batch?.days || "";
    const records = Object.fromEntries(student.attendance.map((record) => [record.date, record.status]));
    const summary = summarize(sessionDates(month, days, Object.keys(records)), records, studentFrom(student), today, days);
    return {
      id: student.id, name: student.name, subject: student.subject || student.batch?.subject || "",
      phone: student.phone || "", schedule: `${DAYS.filter((day) => parseDays(days).has(day.v)).map((day) => day.l).join(", ") || "No weekly schedule"} · ${student.time || student.batch?.time || "16:00"}`,
      ...summary,
    };
  });
  const totals = rows.reduce((acc, row) => ({ present: acc.present + row.present, absent: acc.absent + row.absent, pending: acc.pending + row.pending }), { present: 0, absent: 0, pending: 0 });
  return <>
    <header className="hero ph row between wrapx"><div><p className="eyebrow">YOUR PEOPLE</p><h1>Students</h1><p className="muted">Every learner, subject, and attendance history in one place.</p></div><div className="row gap"><Link className="btn sm" href={`?month=${shiftMonth(month, -1)}`}>‹</Link><b>{monthLabel(month)}</b><Link className="btn sm" href={`?month=${shiftMonth(month, 1)}`}>›</Link></div></header>
    <section className="tiles"><div className="tile"><b>{students.length}</b><span>Total students</span></div><div className="tile g"><b>{totals.present}</b><span>Present this month</span></div><div className="tile r"><b>{totals.absent}</b><span>Absent this month</span></div><div className="tile y"><b>{totals.pending}</b><span>Not yet marked</span></div></section>
    <details className="card add" open={!students.length}><summary>＋ Add a student</summary><form action={createStudent} className="stack"><StudentFields /><button className="btn primary fit">Create student profile</button></form></details>
    <section className="card student-table"><div className="row between wrapx"><div><p className="eyebrow">STUDENT DIRECTORY</p><h2>Individual progress</h2></div></div><StudentDirectory rows={rows} monthLabel={monthLabel(month)} /></section>
  </>;
}
