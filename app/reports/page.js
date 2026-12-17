import Link from "next/link";
import { db } from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { todayStr, sessionDates, summarize, studentFrom, shiftMonth, monthLabel, monthDays, isClassDay, dayNum, initials } from "@/lib/time";
import { daysOf, subjectOf } from "@/lib/roster";
import ReportTable from "@/components/ReportTable";
import { Left, Right, Check, Users } from "@/components/Icons";

export const dynamic = "force-dynamic";
export const metadata = { title: "Reports" };

export default async function Reports({ searchParams }) {
  requireAuth();
  const today = todayStr();
  const month = /^\d{4}-\d{2}$/.test(searchParams?.month || "") ? searchParams.month : today.slice(0, 7);
  const students = await db.student.findMany({ orderBy: { name: "asc" }, include: { batch: true, attendance: { where: { date: { startsWith: month } } } } });

  const rows = students.map((s) => {
    const days = daysOf(s);
    const rec = Object.fromEntries(s.attendance.map((a) => [a.date, a.status]));
    const sum = summarize(sessionDates(month, days, Object.keys(rec)), rec, studentFrom(s), today, days);
    return { id: s.id, name: s.name, subject: subjectOf(s), present: sum.present, absent: sum.absent, pending: sum.pending, total: sum.total, pct: sum.pct };
  });
  const t = rows.reduce((a, r) => ({ p: a.p + r.present, a: a.a + r.absent, u: a.u + r.pending }), { p: 0, a: 0, u: 0 });
  const grand = t.p + t.a + t.u;
  const rate = grand ? Math.round((t.p / grand) * 100) : null;
  const low = rows.filter((r) => r.pct !== null && r.pct < 75).sort((a, b) => a.pct - b.pct);

  // one bar per day: how many students had a lesson, split by mark
  const rec = (s, d) => s.attendance.find((a) => a.date === d)?.status;
  const dates = monthDays(month);
  const bars = dates.map((d) => {
    const active = students.filter((s) => studentFrom(s) <= d && (isClassDay(d, daysOf(s)) || rec(s, d)));
    const p = active.filter((s) => rec(s, d) === "PRESENT").length, a = active.filter((s) => rec(s, d) === "ABSENT").length;
    return { d, n: active.length, p, a, u: d > today ? 0 : active.length - p - a, future: d > today };
  });
  const maxN = Math.max(1, ...bars.map((b) => b.n));
  const hasData = bars.some((b) => b.n && !b.future);

  return (
    <>
      <header className="page-head">
        <div><h1>Reports</h1><p className="sub">How attendance went in {monthLabel(month)}.</p></div>
        <div className="date-nav noprint">
          <Link className="btn btn-sm btn-icon" href={`?month=${shiftMonth(month, -1)}`} aria-label="Previous month"><Left size={18} /></Link>
          <span className="btn btn-sm" style={{ pointerEvents: "none", minWidth: 150 }}>{monthLabel(month)}</span>
          <Link className="btn btn-sm btn-icon" href={`?month=${shiftMonth(month, 1)}`} aria-label="Next month"><Right size={18} /></Link>
        </div>
      </header>

      {!rows.length ? (
        <div className="panel empty"><span className="art"><Users size={30} /></span><h2>Nothing to report yet</h2><p>Reports appear once you add students and mark attendance.</p><Link href="/students" className="btn btn-primary">Add students</Link></div>
      ) : (
        <>
          <section className="stats" aria-label="Month totals">
            <div className={`stat ${rate === null ? "" : rate >= 75 ? "ok" : "bad"}`}><b>{rate === null ? "–" : `${rate}%`}</b><span>Overall attendance</span></div>
            <div className="stat ok"><b>{t.p}</b><span>Present marks</span></div>
            <div className="stat bad"><b>{t.a}</b><span>Absent marks</span></div>
            <div className="stat warn"><b>{t.u}</b><span>Not marked yet</span></div>
          </section>

          <div className="two-col" style={{ gridTemplateColumns: "minmax(0, 1fr) minmax(280px, 360px)", marginBottom: 22 }}>
            <section className="panel">
              <div className="panel-head"><h2>Day by day</h2><div className="legend" style={{ marginTop: 0 }}><span className="chip ok">Present</span><span className="chip bad">Absent</span><span className="chip warn">Not marked</span></div></div>
              {hasData ? (
                <>
                  <div className="chart" style={{ "--n": bars.length }} role="img" aria-label={`Daily attendance for ${monthLabel(month)}`}>
                    {bars.map((b) => b.n && !b.future ? (
                      <div key={b.d} className="col" style={{ height: `${Math.max(14, (b.n / maxN) * 100)}%` }} title={`${dayNum(b.d)} ${monthLabel(month)}: ${b.p} present, ${b.a} absent, ${b.u} not marked`}>
                        <i className="p" style={{ height: `${(b.p / b.n) * 100}%` }} /><i className="a" style={{ height: `${(b.a / b.n) * 100}%` }} /><i className="u" style={{ height: `${(b.u / b.n) * 100}%` }} />
                      </div>
                    ) : <div key={b.d} className="col empty-day" title={`${dayNum(b.d)}: ${b.future ? "upcoming" : "no lessons"}`} />)}
                  </div>
                  <div className="chart-axis" style={{ "--n": bars.length }} aria-hidden="true">{bars.map((b) => <span key={b.d} className={dayNum(b.d) === 1 || dayNum(b.d) % 5 === 0 ? "show" : ""}>{dayNum(b.d)}</span>)}</div>
                </>
              ) : <p className="muted">No lessons have happened in this month yet.</p>}
            </section>

            <section className="panel">
              <div className="panel-head"><h2>Needs attention</h2><span className="hint">Below 75%</span></div>
              {low.length ? (
                <ul className="attention">{low.slice(0, 6).map((r) => (
                  <li key={r.id}><span className="avatar sm">{initials(r.name)}</span><Link href={`/students/${r.id}`} className="grow"><b>{r.name}</b><br /><small className="muted">{r.absent} absent of {r.total} lessons</small></Link><span className="rate num">{r.pct}%</span></li>
                ))}</ul>
              ) : <p className="muted" style={{ display: "flex", gap: 8, alignItems: "center" }}><Check className="ok" />Everyone is at 75% or above.</p>}
            </section>
          </div>

          <ReportTable rows={rows} monthLabel={monthLabel(month)} filename={`hajira-${month}.csv`} />
        </>
      )}
    </>
  );
}
