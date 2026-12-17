import Link from "next/link";
import { db } from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { todayStr, isDate, addDays, dayName, dayNum, longDate } from "@/lib/time";
import { dayRows, marked, expectedCount } from "@/lib/roster";
import AttendanceBoard from "@/components/AttendanceBoard";
import DateJump from "@/components/DateJump";
import CsvExportButton from "@/components/CsvExportButton";
import { Left, Right, Info, Lock, Users } from "@/components/Icons";

export const dynamic = "force-dynamic";
export const metadata = { title: "Attendance" };

export default async function AttendancePage({ searchParams }) {
  requireAuth();
  const today = todayStr();
  const date = isDate(searchParams?.date) ? searchParams.date : today;

  // seven-day strip that always contains the selected day
  const end = date > today ? date : addDays(date, 3) < today ? addDays(date, 3) : today;
  const strip = Array.from({ length: 7 }, (_, i) => addDays(end, i - 6));

  const students = await db.student.findMany({
    orderBy: { name: "asc" },
    include: { batch: true, attendance: { where: { date: { in: strip } } } },
  });

  const rows = dayRows(students, date);
  const editable = rows.some((r) => r.editable);
  const allLocked = rows.length > 0 && rows.every((r) => r.state === "locked");
  const stripState = (d) => {
    if (d > today) return "";
    const r = dayRows(students, d);
    const e = expectedCount(r), m = marked(r);
    return e && m === e ? "full" : m ? "part" : "";
  };

  return (
    <>
      <header className="page-head">
        <div>
          <h1>Take attendance</h1>
          <p className="sub">{longDate(date)}{date === today ? ", today" : ""}</p>
        </div>
        <div className="date-nav noprint">
          <Link className="btn btn-sm btn-icon" href={`?date=${addDays(date, -1)}`} aria-label="Previous day"><Left size={18} /></Link>
          {date !== today && <Link className="btn btn-sm" href="?">Today</Link>}
          <Link className="btn btn-sm btn-icon" href={`?date=${addDays(date, 1)}`} aria-label="Next day"><Right size={18} /></Link>
          <DateJump value={date} />
        </div>
      </header>

      <nav className="dates" aria-label="Choose a day">
        {strip.map((d) => (
          <Link key={d} href={`?date=${d}`} className={`date-chip ${d > today ? "future" : ""}`} aria-current={d === date ? "date" : undefined} scroll={false}>
            <small>{d === today ? "Today" : dayName(d)}</small><b>{dayNum(d)}</b><i className={stripState(d)} aria-hidden="true" />
            <span className="sr">{stripState(d) === "full" ? ", all marked" : stripState(d) === "part" ? ", partly marked" : ""}</span>
          </Link>
        ))}
      </nav>

      {!students.length ? (
        <div className="panel empty" style={{ marginTop: 14 }}>
          <span className="art"><Users size={30} /></span><h2>No students yet</h2>
          <p>Add a student first, then come back here to mark who attended.</p>
          <Link href="/students" className="btn btn-primary">Add a student</Link>
        </div>
      ) : !rows.length ? (
        <div className="panel empty" style={{ marginTop: 14 }}><h2>No one had joined yet</h2><p>Students are counted from their first lesson date. Pick a later day.</p></div>
      ) : (
        <div style={{ marginTop: 14 }} className="stack">
          {date > today && <p className="banner"><Info /><span><b>This day hasn’t started.</b> You can mark attendance once the day begins.</span></p>}
          {allLocked && <p className="banner warn"><Lock /><span><b>This day is locked.</b> Attendance can be changed for 24 hours after each lesson time. You can still read it here.</span></p>}
          {editable && <p className="small muted">Tap <b>Present</b> or <b>Absent</b>. Marks save by themselves. Tap again to clear a mark.</p>}
          <AttendanceBoard key={date} date={date} students={rows} />
          <div className="cluster noprint">
            <CsvExportButton label="Download this day" filename={`attendance-${date}.csv`}
              columns={["Date", "Student", "Subject", "Lesson time", "Status", "Scheduled"].map((l) => ({ key: l, label: l }))}
              rows={rows.map((r) => ({ Date: date, Student: r.name, Subject: r.subject, "Lesson time": r.timeLabel, Status: r.status === "PENDING" ? "Not marked" : r.status === "PRESENT" ? "Present" : "Absent", Scheduled: r.scheduled ? "Yes" : "Extra lesson" }))} />
          </div>
        </div>
      )}
    </>
  );
}
