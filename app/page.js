import Link from "next/link";
import { db } from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { todayStr, isDate, fmtDate, windowState, isClassDay, sessionDates, summarize, studentFrom, shiftMonth, monthLabel, monthDays, addDays, parseDays, DAYS } from "@/lib/time";
import { createBatch } from "./actions";
import DayPicker from "@/components/DayPicker";
import AttendanceBoard from "@/components/AttendanceBoard";
import Calendar from "@/components/Calendar";

export const dynamic = "force-dynamic";
const PILL = { open: ["g", "Open"], future: ["f", "Not started"], locked: ["r", "Locked"] };

export default async function Home({ searchParams }) {
  requireAuth();
  const today = todayStr();
  const date = isDate(searchParams?.date) ? searchParams.date : today;
  const month = /^\d{4}-\d{2}$/.test(searchParams?.month || "") ? searchParams.month : date.slice(0, 7);

  const batches = await db.batch.findMany({ orderBy: { createdAt: "asc" }, include: { students: { orderBy: { name: "asc" } } } });
  const recs = await db.attendance.findMany({ where: { OR: [{ date: { startsWith: month } }, { date }] } });
  const st = {}, bdates = {};
  for (const r of recs) {
    ((st[r.batchId] ||= {})[r.studentId] ||= {})[r.date] = r.status;
    (bdates[r.batchId] ||= new Set()).add(r.date);
  }
  const status = (b, s, d) => st[b.id]?.[s.id]?.[d] || "PENDING";
  const markedOn = (b, d) => b.students.filter((s) => status(b, s, d) !== "PENDING").length;
  const heldOn = (b, d) => isClassDay(d, b.days) || bdates[b.id]?.has(d);

  // calendar
  const calData = {};
  for (const d of monthDays(month)) {
    const items = batches.filter((b) => heldOn(b, d));
    if (!items.length) continue;
    const dots = items.map((b) => (d > today ? "f" : b.students.length && markedOn(b, d) === b.students.length ? "g" : "y"));
    calData[d] = { dots, tone: d > today ? "f" : dots.every((x) => x === "g") ? "g" : "y", title: items.map((b) => b.name).join(", ") };
  }

  // selected day
  const sched = batches.filter((b) => heldOn(b, date));
  const others = batches.filter((b) => !sched.includes(b));
  const toMark = sched.reduce((n, b) => n + b.students.length - markedOn(b, date), 0);

  // month summary per class
  const summary = batches.map((b) => {
    const ds = sessionDates(month, b.days, [...(bdates[b.id] || [])]);
    let p = 0, a = 0, y = 0;
    for (const s of b.students) {
      const r = summarize(ds, st[b.id]?.[s.id] || {}, studentFrom(s), today, b.days);
      p += r.present; a += r.absent; y += r.pending;
    }
    const t = p + a + y;
    return { b, held: ds.filter((d) => d <= today).length, p, a, y, pct: t ? Math.round((p / t) * 100) : null };
  });
  const tp = summary.reduce((n, r) => n + r.p, 0), tt = summary.reduce((n, r) => n + r.p + r.a + r.y, 0);
  const totalStudents = batches.reduce((n, b) => n + b.students.length, 0);

  const ClassBoard = ({ b, open }) => {
    const state = windowState(date, b.time);
    const [pc, pl] = PILL[state];
    const n = b.students.length, m = markedOn(b, date);
    return (
      <details className="card dcls" open={open}>
        <summary>
          <div className="dinfo"><h3>{b.name}</h3><span className="muted small">{b.time} · {m} of {n} marked</span></div>
          <div className="prog slim"><div style={{ width: `${n ? (m / n) * 100 : 0}%` }} /></div>
          <span className={`pill ${pc}`}>{pl}</span>
        </summary>
        <div className="dbody">
          {n ? <AttendanceBoard key={`${b.id}-${date}`} batchId={b.id} date={date} students={b.students.map((s) => ({ id: s.id, name: s.name, status: status(b, s, date) }))} editable={state === "open"} />
             : <p className="muted pad">No students in this class yet. <Link className="slink" href={`/batches/${b.id}?tab=students`}>Add students</Link></p>}
          <p className="small"><Link className="slink" href={`/batches/${b.id}?date=${date}`}>Open full class page ›</Link></p>
        </div>
      </details>
    );
  };

  return (
    <>
      <header className="ph row between wrapx">
        <div>
          <p className="muted">{date === today ? "Today" : "Selected day"}</p>
          <h1>{fmtDate(date)}</h1>
        </div>
        <div className="row gap">
          <Link className="btn sm" href={`?date=${addDays(date, -1)}`} aria-label="Previous day">‹ Prev</Link>
          {date !== today && <Link className="btn sm primary" href="/">Today</Link>}
          <Link className="btn sm" href={`?date=${addDays(date, 1)}`} aria-label="Next day">Next ›</Link>
        </div>
      </header>

      <section className="tiles">
        <div className="tile"><b>{batches.length}</b><span>Classes</span></div>
        <div className="tile"><b>{totalStudents}</b><span>Students</span></div>
        <div className="tile y"><b>{toMark}</b><span>Still to mark on this day</span></div>
        <div className="tile g"><b>{tt ? `${Math.round((tp / tt) * 100)}%` : "–"}</b><span>{monthLabel(month)} rate</span></div>
      </section>

      <div className="dash">
        <aside className="col">
          <section className="card">
            <div className="row between">
              <h2>{monthLabel(month)}</h2>
              <div className="row gap">
                <Link className="btn ghost sm" href={`?month=${shiftMonth(month, -1)}&date=${date}`} aria-label="Previous month">‹</Link>
                <Link className="btn ghost sm" href={`?month=${shiftMonth(month, 1)}&date=${date}`} aria-label="Next month">›</Link>
              </div>
            </div>
            <Calendar month={month} data={calData} selected={date} today={today} href={(d) => `?month=${month}&date=${d}`} />
            <div className="legend"><i className="chip g sm">All marked</i><i className="chip y sm">Incomplete</i><i className="chip f sm">Upcoming</i></div>
            <p className="muted small">Tap a day to take or review its attendance.</p>
          </section>
        </aside>

        <div className="col">
          <h2 className="sh0">Attendance for {fmtDate(date)}</h2>
          {sched.map((b) => <ClassBoard key={b.id} b={b} open />)}
          {!sched.length && <div className="card empty"><h3>No class scheduled on this day</h3><p className="muted">Pick another day in the calendar, or take attendance for an extra class below.</p></div>}
          {others.length > 0 && (
            <>
              <h3 className="sh2">Extra class on this day</h3>
              {others.map((b) => <ClassBoard key={b.id} b={b} open={false} />)}
            </>
          )}
        </div>
      </div>

      <section className="card">
        <h2>{monthLabel(month)} — class summary</h2>
        <div className="scroll">
          <table className="tbl">
            <thead><tr><th>Class</th><th>Days</th><th>Students</th><th>Held so far</th><th className="g">Studied</th><th className="r">Didn’t</th><th className="y">Not yet</th><th>Rate</th></tr></thead>
            <tbody>
              {summary.map(({ b, held, p, a, y, pct }) => (
                <tr key={b.id}>
                  <td><Link className="slink" href={`/batches/${b.id}?tab=register&date=${month}-01`}>{b.name}</Link></td>
                  <td>{DAYS.filter((d) => parseDays(b.days).has(d.v)).map((d) => d.l).join(", ")}</td>
                  <td>{b.students.length}</td><td>{held}</td><td className="g">{p}</td><td className="r">{a}</td><td className="y">{y}</td><td><b>{pct === null ? "–" : `${pct}%`}</b></td>
                </tr>
              ))}
            </tbody>
          </table>
          {!summary.length && <p className="muted pad c">No classes yet.</p>}
        </div>
      </section>

      <details className="card add" open={!batches.length}>
        <summary>＋ Add a new class</summary>
        <form action={createBatch} className="stack">
          <div className="row gap wrapx">
            <input className="inp" name="name" placeholder="Class name (e.g. Class 9 – Math)" required />
            <input className="inp" name="subject" placeholder="Subject (optional)" />
            <input className="inp" name="time" type="time" defaultValue="16:00" title="Class start time" />
          </div>
          <div><p className="lbl2">Regular class days</p><DayPicker value="6,1,3" /></div>
          <button className="btn primary fit">Add class</button>
        </form>
      </details>
    </>
  );
}
