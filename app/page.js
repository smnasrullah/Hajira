import Link from "next/link";
import { db } from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { todayStr, isDate, fmtDate, longDate, greeting, sessionDates, summarize, studentFrom, shiftMonth, monthLabel, monthDays, isClassDay, initials } from "@/lib/time";
import { dayRows, daysOf, marked, expectedCount } from "@/lib/roster";
import Calendar from "@/components/Calendar";
import { ClipCheck, Users, Left, Right, Check } from "@/components/Icons";

export const dynamic = "force-dynamic";
export const metadata = { title: "Home" };

const STATUS_CHIP = { PRESENT: ["ok", "Present"], ABSENT: ["bad", "Absent"], PENDING: ["warn", "Not marked"] };

export default async function Home({ searchParams }) {
  requireAuth();
  const today = todayStr();
  const date = isDate(searchParams?.date) ? searchParams.date : today;
  const month = /^\d{4}-\d{2}$/.test(searchParams?.month || "") ? searchParams.month : date.slice(0, 7);
  const students = await db.student.findMany({
    orderBy: { name: "asc" },
    include: { batch: true, attendance: { where: { OR: [{ date: { startsWith: month } }, { date }] } } },
  });

  const rows = dayRows(students, date);
  const expected = rows.filter((r) => r.expected).sort((a, b) => a.time.localeCompare(b.time) || a.name.localeCompare(b.name));
  const doneCount = marked(rows);
  const toMark = expectedCount(rows) - doneCount;

  // month numbers per student
  const per = students.map((s) => {
    const days = daysOf(s);
    const rec = Object.fromEntries(s.attendance.filter((a) => a.date.startsWith(month)).map((a) => [a.date, a.status]));
    return { s, ...summarize(sessionDates(month, days, Object.keys(rec)), rec, studentFrom(s), today, days) };
  });
  const totals = per.reduce((t, p) => ({ present: t.present + p.present, absent: t.absent + p.absent, pending: t.pending + p.pending }), { present: 0, absent: 0, pending: 0 });
  const grand = totals.present + totals.absent + totals.pending;
  const rate = grand ? Math.round((totals.present / grand) * 100) : null;
  const attention = per.filter((p) => p.pct !== null && p.pct < 75 && p.total >= 2).sort((a, b) => a.pct - b.pct).slice(0, 5);

  // calendar
  const recOf = (s, d) => s.attendance.find((a) => a.date === d)?.status;
  const calData = {};
  for (const d of monthDays(month)) {
    const active = students.filter((s) => studentFrom(s) <= d && (isClassDay(d, daysOf(s)) || recOf(s, d)));
    if (!active.length) continue;
    const present = active.filter((s) => recOf(s, d) === "PRESENT").length;
    const absent = active.filter((s) => recOf(s, d) === "ABSENT").length;
    const pending = active.length - present - absent;
    calData[d] = {
      tone: d > today ? "f" : pending === 0 ? "g" : "y",
      counts: { present, absent, pending },
      title: `${present} present, ${absent} absent, ${pending} not marked`,
    };
  }

  const groups = [
    { key: "g", label: "Present", list: rows.filter((r) => r.status === "PRESENT") },
    { key: "r", label: "Absent", list: rows.filter((r) => r.status === "ABSENT") },
    { key: "y", label: "Not marked", list: rows.filter((r) => r.status === "PENDING" && r.scheduled) },
    { key: "n", label: "No lesson this day", list: rows.filter((r) => r.status === "PENDING" && !r.scheduled) },
  ];

  const isToday = date === today;
  const attendHref = `/attendance?date=${date}`;

  if (!students.length) {
    return (
      <>
        <header className="page-head"><div><h1>{greeting()}</h1><p className="sub">Let’s set up your register. It takes about a minute.</p></div></header>
        <section className="panel">
          <ol className="steps">
            <li><div><b>Add your students</b><p>Enter a name and subject for each student.</p></div></li>
            <li><div><b>Choose lesson days and time</b><p>Each student has their own weekly schedule, so every day’s list is ready for you.</p></div></li>
            <li><div><b>Take attendance</b><p>Tap Present or Absent. It saves by itself.</p></div></li>
          </ol>
          <Link href="/students" className="btn btn-primary" style={{ marginTop: 22 }}><Users />Add your first student</Link>
        </section>
      </>
    );
  }

  return (
    <>
      <section className="today" aria-labelledby="today-h">
        <div>
          <p className="greet">{isToday ? greeting() : "You are viewing another day"}</p>
          <h1 id="today-h">{isToday ? longDate(date) : fmtDate(date)}</h1>
          <div className="progress-line">
            {expectedCount(rows) ? (
              <>
                <p><b className="num">{doneCount} of {expectedCount(rows)}</b> students marked{toMark === 0 ? ". All done." : `. ${toMark} to go.`}</p>
                <div className="meter" role="progressbar" aria-valuemin={0} aria-valuemax={expectedCount(rows)} aria-valuenow={doneCount} aria-label="Attendance marked"><span style={{ width: `${(doneCount / expectedCount(rows)) * 100}%` }} /></div>
              </>
            ) : <p>No lessons are scheduled for this day.</p>}
          </div>
        </div>
        <div className="stack" style={{ gap: 10 }}>
          <Link href={attendHref} className="btn btn-light"><ClipCheck />{toMark === 0 && expectedCount(rows) ? "Review attendance" : "Take attendance"}</Link>
          {!isToday && <Link href="/" className="btn btn-ghost-light">Back to today</Link>}
        </div>
      </section>

      <section className="stats" aria-label="Summary">
        <div className="stat"><b>{students.length}</b><span>Students</span></div>
        <div className="stat"><b>{expectedCount(rows)}</b><span>{isToday ? "Lessons today" : "Lessons this day"}</span></div>
        <div className={`stat ${toMark ? "warn" : "ok"}`}><b>{toMark}</b><span>Still to mark</span></div>
        <div className={`stat ${rate === null ? "" : rate >= 75 ? "ok" : "bad"}`}><b>{rate === null ? "–" : `${rate}%`}</b><span>Attendance in {monthLabel(month)}</span></div>
      </section>

      <div className="home-grid">
        <div className="stack">
          <section className="panel" aria-labelledby="lessons-h">
            <div className="panel-head">
              <h2 id="lessons-h">{isToday ? "Today’s lessons" : `Lessons on ${fmtDate(date)}`}</h2>
              <Link className="link" href={attendHref}>Open attendance <Right size={16} /></Link>
            </div>
            {expected.length ? (
              <ul className="sched">
                {expected.map((r) => {
                  const [tone, label] = date > today ? ["", "Upcoming"] : STATUS_CHIP[r.status];
                  return (
                    <li key={r.id}>
                      <span className="when">{r.timeLabel}</span>
                      <Link href={`/students/${r.id}`} className="who"><b>{r.name}</b><small>{r.subject || "No subject"}</small></Link>
                      <span className={`chip ${tone}`}>{label}</span>
                    </li>
                  );
                })}
              </ul>
            ) : <p className="muted">Nobody is scheduled. Pick another day on the calendar, or open Attendance to record an extra lesson.</p>}
          </section>

          <section className="panel" aria-labelledby="attn-h">
            <div className="panel-head"><h2 id="attn-h">Needs attention</h2><span className="hint">Below 75% in {monthLabel(month)}</span></div>
            {attention.length ? (
              <ul className="attention">
                {attention.map(({ s, pct, absent, total }) => (
                  <li key={s.id}>
                    <span className="avatar sm">{initials(s.name)}</span>
                    <Link href={`/students/${s.id}`} className="grow"><b>{s.name}</b><br /><small className="muted">Absent {absent} of {total} lessons</small></Link>
                    <span className="rate num">{pct}%</span>
                  </li>
                ))}
              </ul>
            ) : <p className="muted" style={{ display: "flex", gap: 8, alignItems: "center" }}><Check className="ok" />Everyone is at 75% or above this month.</p>}
            <p style={{ marginTop: 14 }}><Link className="link" href={`/reports?month=${month}`}>See the full report <Right size={16} /></Link></p>
          </section>
        </div>

        <section className="panel" aria-labelledby="cal-h">
          <div className="panel-head">
            <h2 id="cal-h">{monthLabel(month)}</h2>
            <div className="cluster" style={{ gap: 4 }}>
              <Link className="btn btn-sm btn-icon btn-quiet" href={`?month=${shiftMonth(month, -1)}&date=${date}`} aria-label="Previous month" scroll={false}><Left size={18} /></Link>
              <Link className="btn btn-sm btn-icon btn-quiet" href={`?month=${shiftMonth(month, 1)}&date=${date}`} aria-label="Next month" scroll={false}><Right size={18} /></Link>
            </div>
          </div>
          <Calendar month={month} data={calData} selected={date} today={today} href={(d) => `?month=${month}&date=${d}`} />
          <div className="legend">
            <span className="chip ok">All marked</span><span className="chip warn">Some not marked</span>
            <span className="small muted" style={{ flexBasis: "100%" }}>Small numbers on each day: present, absent, not marked.</span>
          </div>
          <div className="day-detail">
            <div className="spread"><h3>{fmtDate(date)}</h3><Link className="link small" href={attendHref}>Mark this day</Link></div>
            <div className="group-list">
              {groups.map((g) => (
                <details key={g.key} className={g.key} open={g.key !== "n" && g.list.length > 0}>
                  <summary><i className="pip" />{g.label}<span className="n">{g.list.length}</span></summary>
                  <div className="names">
                    {g.list.length ? g.list.map((r) => <Link key={r.id} href={`/students/${r.id}`}><span>{r.name}</span><small>{r.subject}</small></Link>) : <p>Nobody here.</p>}
                  </div>
                </details>
              ))}
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
