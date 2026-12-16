import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { todayStr, isDate, windowState, fmtDate, isClassDay, classDates, sessionDates, shiftMonth, summarize, studentFrom, monthDays, monthLabel, dayName, parseDays, initials, DAYS } from "@/lib/time";
import { addStudent, deleteStudent, deleteBatch, updateBatch } from "../../actions";
import Calendar from "@/components/Calendar";
import DayPicker from "@/components/DayPicker";
import AttendanceBoard from "@/components/AttendanceBoard";
import ConfirmButton from "@/components/ConfirmButton";

export const dynamic = "force-dynamic";

const pickDate = (month, days, today) => {
  const ds = classDates(month, days);
  if (!ds.length) return `${month}-01`;
  const past = ds.filter((d) => d <= today);
  return past.length ? past[past.length - 1] : ds[0];
};
const SYM = { PRESENT: "P", ABSENT: "A", PENDING: "–", FUTURE: "", NA: "" };
const CLS = { PRESENT: "g", ABSENT: "r", PENDING: "y", FUTURE: "f", NA: "n" };
const PILL = { open: ["g", "Open for attendance", "You can mark attendance until 24 hours after the class starts."], future: ["f", "Not started yet", "This day hasn’t started, so you can’t mark attendance in advance."], locked: ["r", "Locked", "The 24-hour window is over, so this attendance can’t be changed."] };
const TABS = ["attendance", "register", "calendar", "students", "settings"];

export default async function BatchPage({ params, searchParams }) {
  requireAuth();
  const batch = await db.batch.findUnique({ where: { id: params.id }, include: { students: { orderBy: { name: "asc" } } } });
  if (!batch) notFound();

  const tab = TABS.includes(searchParams?.tab) ? searchParams.tab : "attendance";
  const today = todayStr();
  const date = isDate(searchParams?.date) ? searchParams.date : pickDate(today.slice(0, 7), batch.days, today);
  const month = date.slice(0, 7);
  const classDay = isClassDay(date, batch.days);
  const state = windowState(date, batch.time);
  const setDays = parseDays(batch.days);
  const dayList = DAYS.filter((d) => setDays.has(d.v)).map((d) => d.l).join(", ");
  const Q = (o = {}) => `?${new URLSearchParams({ tab, date, ...o })}`;

  const records = await db.attendance.findMany({ where: { batchId: batch.id, date: { startsWith: month } } });
  const recDates = records.map((r) => r.date);
  const dates = sessionDates(month, batch.days, recDates);
  const stripDates = sessionDates(month, batch.days, [...recDates, date]);
  const by = {};
  for (const r of records) (by[r.studentId] ||= {})[r.date] = r.status;

  const students = batch.students.map((s) => ({ id: s.id, name: s.name, status: by[s.id]?.[date] || "PENDING" }));
  const rows = batch.students.map((s) => ({ s, ...summarize(dates, by[s.id] || {}, studentFrom(s), today, batch.days) }));
  const nav = (n) => pickDate(shiftMonth(month, n), batch.days, today);
  const tabLabel = { attendance: "Take attendance", register: "Monthly register", calendar: "Calendar", students: `Students (${batch.students.length})`, settings: "Settings" };
  const [pc, pl, ph] = PILL[state];
  const calData = {};
  for (const d of dates) {
    const n = batch.students.length;
    const m = batch.students.filter((x) => (by[x.id]?.[d] || "PENDING") !== "PENDING").length;
    const p = batch.students.filter((x) => by[x.id]?.[d] === "PRESENT").length;
    calData[d] = d > today ? { tone: "f", title: "Upcoming" } : { tone: n && m === n ? "g" : "y", text: n ? `${p}/${n}` : "", title: `${p} of ${n} studied` };
  }

  return (
    <>
      <header className="ph">
        <p className="crumb"><Link href="/">Dashboard</Link> › {batch.name}</p>
        <h1>{batch.name}</h1>
        <p className="muted">{batch.subject || "No subject"} · starts {batch.time} · {dayList} · {batch.students.length} students</p>
      </header>

      <nav className="tabs" aria-label="Class sections">
        {TABS.map((t) => <Link key={t} href={Q({ tab: t })} className={`tab ${tab === t ? "on" : ""}`} aria-current={tab === t ? "page" : undefined}>{tabLabel[t]}</Link>)}
      </nav>

      {tab === "attendance" && (
        <>
          <section className="card">
            <div className="row between wrapx">
              <div><h2>{fmtDate(date)}</h2><p className="muted small">{!classDay ? "Extra class day. " : ""}{ph}</p></div>
              <span className={`pill ${pc}`}>{pl}</span>
            </div>
            <div className="strip">
              <Link className="btn ghost sm" href={Q({ date: nav(-1) })} aria-label="Previous month">‹</Link>
              <div className="dates">
                {stripDates.map((d) => (
                  <Link key={d} href={Q({ date: d })} className={`dchip ${d === date ? "sel" : ""} ${d > today ? "fut" : ""} ${isClassDay(d, batch.days) ? "" : "extra"}`} title={isClassDay(d, batch.days) ? "" : "Extra class"}>
                    <b>{Number(d.slice(8))}</b><small>{dayName(d)}</small>
                  </Link>
                ))}
              </div>
              <Link className="btn ghost sm" href={Q({ date: nav(1) })} aria-label="Next month">›</Link>
            </div>
            <div className="row between wrapx">
              <p className="muted small">{monthLabel(month)}. Dashed days are extra classes.</p>
              <form method="GET" className="row gap">
                <input type="hidden" name="tab" value="attendance" />
                <input className="inp sm" type="date" name="date" defaultValue={date} aria-label="Pick any date" />
                <button className="btn sm">Go to date</button>
              </form>
            </div>
          </section>
          <section className="card">
            {students.length
              ? <AttendanceBoard key={date} batchId={batch.id} date={date} students={students} editable={state === "open"} />
              : <div className="empty"><h3>No students yet</h3><p className="muted">Add students first, then come back to take attendance.</p><Link className="btn primary" href={Q({ tab: "students" })}>Add students</Link></div>}
          </section>
        </>
      )}

      {tab === "register" && (
        <section className="card">
          <div className="row between wrapx">
            <h2>{monthLabel(month)}</h2>
            <div className="row gap">
              <Link className="btn ghost sm" href={Q({ date: nav(-1) })}>‹ {monthLabel(shiftMonth(month, -1))}</Link>
              <Link className="btn ghost sm" href={Q({ date: nav(1) })}>{monthLabel(shiftMonth(month, 1))} ›</Link>
            </div>
          </div>
          <div className="legend"><i className="chip g sm">P studied</i><i className="chip r sm">A didn’t study</i><i className="chip y sm">– not yet</i></div>
          <div className="scroll">
            <table className="reg">
              <thead>
                <tr>
                  <th className="stick">Student</th>
                  {dates.map((d) => <th key={d}>{Number(d.slice(8))}<small>{dayName(d)}</small></th>)}
                  <th className="tot g">Studied</th><th className="tot r">Didn’t</th><th className="tot y">Not yet</th><th className="tot">Rate</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(({ s, cells, present, absent, pending, pct }) => (
                  <tr key={s.id}>
                    <td className="stick"><Link href={`/students/${s.id}`} className="slink">{s.name}</Link></td>
                    {cells.map((c) => <td key={c.d}><span className={`cell ${CLS[c.s]}`}>{SYM[c.s]}</span></td>)}
                    <td className="tot g">{present}</td><td className="tot r">{absent}</td><td className="tot y">{pending}</td>
                    <td className="tot"><b>{pct === null ? "–" : `${pct}%`}</b></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!rows.length && <p className="muted pad c">Add students to see the register.</p>}
          </div>
        </section>
      )}

      {tab === "calendar" && (
        <section className="card">
          <div className="row between wrapx">
            <h2>{monthLabel(month)}</h2>
            <div className="row gap">
              <Link className="btn ghost sm" href={Q({ date: nav(-1) })}>‹ {monthLabel(shiftMonth(month, -1))}</Link>
              <Link className="btn ghost sm" href={Q({ date: nav(1) })}>{monthLabel(shiftMonth(month, 1))} ›</Link>
            </div>
          </div>
          <Calendar month={month} data={calData} today={today} selected={date} href={(d) => Q({ tab: "attendance", date: d })} />
          <div className="legend"><i className="chip g sm">All marked</i><i className="chip y sm">Incomplete</i><i className="chip f sm">Upcoming</i></div>
          <p className="muted small">Each day shows how many students studied. Tap a day to take or review attendance.</p>
        </section>
      )}

      {tab === "students" && (
        <>
          <section className="card">
            <h2>Add students</h2>
            <p className="muted small">Quick add for this class. For a full profile (guardian, school, notes), use <Link className="slink" href="/students">All students</Link>.</p>
            <form action={addStudent} className="stack">
              <input type="hidden" name="batchId" value={batch.id} />
              <textarea className="inp" name="names" rows={4} placeholder={"One student per line. Phone is optional.\nRahim, 01700000000\nKarim"} />
              <button className="btn primary fit">Add students</button>
            </form>
          </section>
          <section className="card">
            <h2>All students</h2>
            <ul className="plist">
              {rows.map(({ s, present, total, pct }) => (
                <li key={s.id} className="prow">
                  <span className="avatar">{initials(s.name)}</span>
                  <Link href={`/students/${s.id}`} className="pinfo">
                    <b>{s.name}</b>
                    <small className="muted">{s.phone || "No phone"} · {monthLabel(month)}: {present} of {total} studied{pct !== null ? ` (${pct}%)` : ""}</small>
                  </Link>
                  <Link className="btn sm" href={`/students/${s.id}`}>Open register</Link>
                  <form action={deleteStudent}><input type="hidden" name="id" value={s.id} /><ConfirmButton message={`Remove ${s.name} and all their attendance records?`} className="btn ghost sm danger">Remove</ConfirmButton></form>
                </li>
              ))}
            </ul>
            {!rows.length && <p className="muted pad">No students yet.</p>}
          </section>
        </>
      )}

      {tab === "settings" && (
        <section className="card">
          <h2>Class settings</h2>
          <form action={updateBatch} className="stack">
            <input type="hidden" name="id" value={batch.id} />
            <div className="fgrid">
              <label className="fld"><span>Class name *</span><input className="inp" name="name" required defaultValue={batch.name} /></label>
              <label className="fld"><span>Subject</span><input className="inp" name="subject" defaultValue={batch.subject || ""} /></label>
              <label className="fld"><span>Class start time</span><input className="inp" type="time" name="time" defaultValue={batch.time} /></label>
            </div>
            <div><p className="lbl2">Regular class days</p><DayPicker value={batch.days} /></div>
            <p className="muted small">You can still take attendance on any other day as an extra class.</p>
            <button className="btn primary fit">Save changes</button>
          </form>
          <form action={deleteBatch} className="dz">
            <input type="hidden" name="id" value={batch.id} />
            <ConfirmButton message="Delete this class and ALL its students and records? This can’t be undone." className="btn ghost danger">Delete this class</ConfirmButton>
          </form>
        </section>
      )}
    </>
  );
}
