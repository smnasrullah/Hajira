import { db } from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { todayStr, sessionDates, summarize, studentFrom, monthLabel, DAYS, parseDays, fmtTime } from "@/lib/time";
import { daysOf, timeOf, subjectOf } from "@/lib/roster";
import { createStudent } from "../actions";
import StudentFields from "@/components/StudentFields";
import StudentList from "@/components/StudentList";
import SubmitButton from "@/components/SubmitButton";
import { Plus, Chevron, Users } from "@/components/Icons";

export const dynamic = "force-dynamic";
export const metadata = { title: "Students" };

export default async function StudentsPage() {
  requireAuth();
  const today = todayStr();
  const month = today.slice(0, 7);
  const students = await db.student.findMany({ orderBy: { name: "asc" }, include: { batch: true, attendance: { where: { date: { startsWith: month } } } } });
  const rows = students.map((s) => {
    const days = daysOf(s);
    const rec = Object.fromEntries(s.attendance.map((r) => [r.date, r.status]));
    const sum = summarize(sessionDates(month, days, Object.keys(rec)), rec, studentFrom(s), today, days);
    return { id: s.id, name: s.name, subject: subjectOf(s), phone: s.phone || "", dayLabels: DAYS.filter((d) => parseDays(days).has(d.v)).map((d) => d.l), timeLabel: fmtTime(timeOf(s)), present: sum.present, absent: sum.absent, pending: sum.pending, total: sum.total, pct: sum.pct };
  });
  const t = rows.reduce((a, r) => ({ p: a.p + r.present, all: a.all + r.total }), { p: 0, all: 0 });
  const rate = t.all ? Math.round((t.p / t.all) * 100) : null;
  const low = rows.filter((r) => r.pct !== null && r.pct < 75).length;

  return (
    <>
      <header className="page-head"><div><h1>Students</h1><p className="sub">Everyone you teach, with their attendance for {monthLabel(month)}.</p></div></header>

      {rows.length > 0 && (
        <section className="stats" style={{ gridTemplateColumns: "repeat(3, minmax(0, 1fr))" }} aria-label="Summary">
          <div className="stat"><b>{rows.length}</b><span>Students</span></div>
          <div className={`stat ${rate === null ? "" : rate >= 75 ? "ok" : "bad"}`}><b>{rate === null ? "–" : `${rate}%`}</b><span>Attendance this month</span></div>
          <div className={`stat ${low ? "bad" : "ok"}`}><b>{low}</b><span>Below 75%</span></div>
        </section>
      )}

      <details className="panel details-panel" open={!rows.length} style={{ marginBottom: 22 }}>
        <summary><span className="plus-mark"><Plus size={20} /></span>Add a student<Chevron className="caret" /></summary>
        <form action={createStudent} className="stack" style={{ marginTop: 0 }}>
          <StudentFields />
          <div className="form-actions"><SubmitButton pending="Adding…">Add student</SubmitButton></div>
        </form>
      </details>

      {rows.length ? <StudentList rows={rows} /> : (
        <div className="panel empty"><span className="art"><Users size={30} /></span><h2>No students yet</h2><p>Fill in the form above to add your first student. You can add more any time.</p></div>
      )}
    </>
  );
}
