import Link from "next/link";
import { db } from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { todayStr, sessionDates, summarize, studentFrom, shiftMonth, monthLabel, initials } from "@/lib/time";
import { createStudent } from "../actions";
import StudentFields from "@/components/StudentFields";

export const dynamic = "force-dynamic";

export default async function StudentsPage({ searchParams }) {
  requireAuth();
  const today = todayStr();
  const month = /^\d{4}-\d{2}$/.test(searchParams?.month || "") ? searchParams.month : today.slice(0, 7);
  const cls = searchParams?.class || "all";
  const batches = await db.batch.findMany({ orderBy: { createdAt: "asc" }, select: { id: true, name: true } });
  const where = cls === "none" ? { batchId: null } : cls !== "all" ? { batchId: cls } : {};
  const students = await db.student.findMany({
    where, orderBy: { name: "asc" },
    include: { batch: true, attendance: { where: { date: { startsWith: month } } } },
  });
  const rows = students.map((s) => {
    const days = s.batch?.days || "";
    const rec = Object.fromEntries(s.attendance.map((r) => [r.date, r.status]));
    return { s, ...summarize(sessionDates(month, days, Object.keys(rec)), rec, studentFrom(s), today, days) };
  });
  const link = (c) => `?class=${c}&month=${month}`;

  return (
    <>
      <header className="ph row between wrapx">
        <div><p className="muted">Profiles and monthly counts</p><h1>All students</h1></div>
        <div className="row gap">
          <Link className="btn sm" href={`?class=${cls}&month=${shiftMonth(month, -1)}`}>‹</Link>
          <b>{monthLabel(month)}</b>
          <Link className="btn sm" href={`?class=${cls}&month=${shiftMonth(month, 1)}`}>›</Link>
        </div>
      </header>

      <details className="card add" open={!students.length && cls === "all"}>
        <summary>＋ Create a student profile</summary>
        <form action={createStudent} className="stack">
          <StudentFields batches={batches} />
          <button className="btn primary fit">Create profile</button>
        </form>
      </details>

      <div className="filters mb">
        <Link href={link("all")} className={`fbtn ${cls === "all" ? "on" : ""}`}>All</Link>
        {batches.map((b) => <Link key={b.id} href={link(b.id)} className={`fbtn ${cls === b.id ? "on" : ""}`}>{b.name}</Link>)}
        <Link href={link("none")} className={`fbtn ${cls === "none" ? "on" : ""}`}>No class yet</Link>
      </div>

      <section className="card">
        <div className="scroll">
          <table className="tbl">
            <thead><tr><th>Student</th><th>Class</th><th>Phone</th><th>Guardian</th><th className="g">Studied</th><th className="r">Didn’t</th><th className="y">Not yet</th><th>Rate</th></tr></thead>
            <tbody>
              {rows.map(({ s, present, absent, pending, pct }) => (
                <tr key={s.id}>
                  <td><Link href={`/students/${s.id}`} className="who"><span className="avatar">{initials(s.name)}</span><b>{s.name}</b></Link></td>
                  <td>{s.batch ? s.batch.name : <span className="chip y sm">Not assigned</span>}</td>
                  <td>{s.phone || "–"}</td><td>{s.guardian || "–"}</td>
                  <td className="g">{present}</td><td className="r">{absent}</td><td className="y">{pending}</td>
                  <td><b>{pct === null ? "–" : `${pct}%`}</b></td>
                </tr>
              ))}
            </tbody>
          </table>
          {!rows.length && <p className="muted pad c">No students here yet. Create a profile above.</p>}
        </div>
      </section>
    </>
  );
}
