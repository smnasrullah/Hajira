import Link from "next/link";
import { db } from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { todayStr, isDate, fmtDate, windowState, sessionDates, summarize, studentFrom, shiftMonth, monthLabel, monthDays, addDays, isClassDay, initials } from "@/lib/time";
import AttendanceBoard from "@/components/AttendanceBoard";
import Calendar from "@/components/Calendar";
import CsvExportButton from "@/components/CsvExportButton";
import MotionNumber from "@/components/MotionNumber";
import Reveal from "@/components/Reveal";

export const dynamic = "force-dynamic";

export default async function Home({ searchParams }) {
  requireAuth();
  const today = todayStr();
  const date = isDate(searchParams?.date) ? searchParams.date : today;
  const month = /^\d{4}-\d{2}$/.test(searchParams?.month || "") ? searchParams.month : date.slice(0, 7);
  const students = await db.student.findMany({ orderBy: { name: "asc" }, include: { batch: true, attendance: { where: { OR: [{ date: { startsWith: month } }, { date }] } } } });
  const records = {};
  for (const s of students) for (const a of s.attendance) ((records[s.id] ||= {})[a.date] = a.status);
  const dayStudents = students.filter((s) => (s.joined || "0000-00-00") <= date);
  const marked = dayStudents.filter((s) => records[s.id]?.[date] && records[s.id][date] !== "PENDING").length;
  const scheduled = dayStudents.filter((s) => isClassDay(date, s.days || s.batch?.days || "0,1,2,3,4,5,6"));
  const dayRows = dayStudents.map((s) => {
    const sessionTime = s.time || s.batch?.time || "16:00";
    return { id: s.id, name: s.name, subject: s.subject || s.batch?.subject || "Subject not set", status: records[s.id]?.[date] || "PENDING", editable: windowState(date, sessionTime) === "open", scheduled: isClassDay(date, s.days || s.batch?.days || "") };
  });
  const calData = {};
  for (const d of monthDays(month)) {
    const active = students.filter((s) => (s.joined || "0000-00-00") <= d && (isClassDay(d, s.days || s.batch?.days || "") || records[s.id]?.[d]));
    if (!active.length) continue;
    const present = active.filter((s) => records[s.id]?.[d] === "PRESENT");
    const absent = active.filter((s) => records[s.id]?.[d] === "ABSENT");
    const pending = active.filter((s) => !records[s.id]?.[d] || records[s.id]?.[d] === "PENDING");
    const complete = pending.length === 0;
    const title = [
      `Present: ${present.map((s) => s.name).join(", ") || "none"}`,
      `Absent: ${absent.map((s) => s.name).join(", ") || "none"}`,
      `Not marked: ${pending.map((s) => s.name).join(", ") || "none"}`,
    ].join(" · ");
    calData[d] = { tone: d > today ? "f" : complete ? "g" : "y", counts: { present: present.length, absent: absent.length, pending: pending.length }, title };
  }
  const dayGroups = [
    { key: "PRESENT", label: "Present", tone: "g", students: dayRows.filter((s) => s.status === "PRESENT") },
    { key: "ABSENT", label: "Absent", tone: "r", students: dayRows.filter((s) => s.status === "ABSENT") },
    { key: "PENDING", label: "Not marked", tone: "y", students: dayRows.filter((s) => s.status === "PENDING" && s.scheduled) },
    { key: "OFF", label: "Not scheduled", tone: "n", students: dayRows.filter((s) => s.status === "PENDING" && !s.scheduled) },
  ];
  const totals = { present: 0, absent: 0, pending: 0 };
  const summaries = students.map((s) => {
    const days = s.days || s.batch?.days || "";
    const rec = Object.fromEntries(s.attendance.filter((a) => a.date.startsWith(month)).map((a) => [a.date, a.status]));
    const sum = summarize(sessionDates(month, days, Object.keys(rec)), rec, studentFrom(s), today, days);
    totals.present += sum.present; totals.absent += sum.absent; totals.pending += sum.pending;
    return { s, ...sum };
  });
  const total = totals.present + totals.absent + totals.pending;
  return <>
    <header className="hero ph row between wrapx">
      <div><p className="eyebrow">{date === today ? "TODAY'S REGISTER" : "ATTENDANCE REGISTER"}</p><h1>{fmtDate(date)}</h1><p className="muted">Each student has an individual subject and weekly schedule.</p></div>
      <div className="row gap"><Link className="btn sm" href={`?date=${addDays(date, -1)}&month=${month}`}>‹ Prev</Link>{date !== today && <Link className="btn sm primary" href="/">Today</Link>}<Link className="btn sm" href={`?date=${addDays(date, 1)}&month=${month}`}>Next ›</Link></div>
    </header>
    <section className="tiles">
      <div className="tile"><b><MotionNumber value={students.length} /></b><span>Students</span></div><div className="tile"><b><MotionNumber value={scheduled.length} /></b><span>Scheduled today</span></div><div className="tile y"><b><MotionNumber value={Math.max(dayStudents.length - marked, 0)} /></b><span>Still to mark</span></div><div className="tile g"><b>{total ? <MotionNumber value={Math.round(totals.present / total * 100)} suffix="%" /> : "–"}</b><span>{monthLabel(month)} attendance</span></div>
    </section>
    <div className="dash">
      <aside className="col"><Reveal><section className="card calendar-card"><div className="row between"><div><p className="eyebrow">MONTH VIEW</p><h2>{monthLabel(month)}</h2></div><div className="row gap"><Link className="btn ghost sm" href={`?month=${shiftMonth(month, -1)}&date=${date}`} aria-label="Previous month">‹</Link><Link className="btn ghost sm" href={`?month=${shiftMonth(month, 1)}&date=${date}`} aria-label="Next month">›</Link></div></div><Calendar month={month} data={calData} selected={date} today={today} href={(d) => `?month=${month}&date=${d}`} /><div className="legend"><i className="chip g sm">P present</i><i className="chip r sm">A absent</i><i className="chip y sm">· unmarked</i></div><div className="day-breakdown"><div className="row between breakdown-title"><div><p className="eyebrow">SELECTED DAY</p><h3>{fmtDate(date)}</h3></div><span className="muted small">{dayStudents.length} students</span></div><div className="breakdown-groups">{dayGroups.map((group) => <details key={group.key} className={`breakdown-group ${group.tone}`} open={group.key !== "OFF" && group.students.length > 0}><summary><span className="breakdown-dot" /><b>{group.label}</b><span className="breakdown-count">{group.students.length}</span></summary><div className="breakdown-names">{group.students.length ? group.students.map((student) => <Link key={student.id} href={`/students/${student.id}`}><b>{student.name}</b><small>{student.subject}</small></Link>) : <p className="muted small">No students in this group.</p>}</div></details>)}</div></div></section></Reveal>
      <Link className="card add-student-link" href="/students"><span className="add-mark">＋</span><span><b>Manage students</b><small>Add profiles and subjects</small></span><b>›</b></Link></aside>
      <section className="col attendance-panel"><div className="row between wrapx panel-title"><div><p className="eyebrow">STUDENT ROSTER</p><h2>Take attendance</h2></div><div className="row gap"><span className="muted small">{marked} of {dayStudents.length} marked</span><CsvExportButton filename={`attendance-${date}.csv`} label="Export day" columns={[{ key: "date", label: "Date" }, { key: "name", label: "Student" }, { key: "subject", label: "Subject" }, { key: "status", label: "Status" }, { key: "scheduled", label: "Scheduled" }]} rows={dayRows.map((student) => ({ date, name: student.name, subject: student.subject, status: student.status, scheduled: student.scheduled ? "Yes" : "Extra lesson" }))} /></div></div>
        {!dayStudents.length ? <div className="card empty"><h3>Your student register is ready</h3><p className="muted">Add a student and their subject to start recording attendance.</p><Link href="/students" className="btn primary">Add your first student</Link></div> : <div className="card"><AttendanceBoard key={date} date={date} students={dayRows} editable={dayRows.some((s) => s.editable)} /></div>}
      </section>
    </div>
    <section className="card summary-card"><div className="row between wrapx"><div><p className="eyebrow">INDIVIDUAL PROGRESS</p><h2>{monthLabel(month)} summary</h2></div><Link href="/students" className="slink">View all students ›</Link></div>
      <div className="scroll"><table className="tbl"><thead><tr><th>Student</th><th>Subject</th><th>Sessions</th><th className="g">Present</th><th className="r">Absent</th><th className="y">Not marked</th><th>Rate</th></tr></thead><tbody>{summaries.map(({ s, total, present, absent, pending, pct }) => <tr key={s.id}><td><Link href={`/students/${s.id}`} className="who"><span className="avatar">{initials(s.name)}</span><b>{s.name}</b></Link></td><td>{s.subject || s.batch?.subject || "—"}</td><td>{total}</td><td className="g">{present}</td><td className="r">{absent}</td><td className="y">{pending}</td><td><b>{pct === null ? "—" : `${pct}%`}</b></td></tr>)}</tbody></table></div>
    </section>
  </>;
}
