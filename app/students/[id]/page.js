import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { todayStr, sessionDates, shiftMonth, summarize, studentFrom, monthLabel, fmtDate, dayName, windowState, initials } from "@/lib/time";
import { updateStudent, deleteStudent } from "../../actions";
import DayStatus from "@/components/DayStatus";
import Calendar from "@/components/Calendar";
import StudentFields from "@/components/StudentFields";
import ConfirmButton from "@/components/ConfirmButton";
import PrintButton from "@/components/PrintButton";

export const dynamic = "force-dynamic";

const LABEL = { PRESENT: "Studied", ABSENT: "Didn’t study", PENDING: "Not yet", FUTURE: "Upcoming", NA: "Before joining" };
const CLS = { PRESENT: "g", ABSENT: "r", PENDING: "y", FUTURE: "f", NA: "n" };
const TXT = { PRESENT: "P", ABSENT: "A", PENDING: "–", FUTURE: "" };

export default async function StudentPage({ params, searchParams }) {
  requireAuth();
  const st = await db.student.findUnique({ where: { id: params.id }, include: { batch: true, attendance: true } });
  if (!st) notFound();

  const today = todayStr();
  const from = studentFrom(st);
  const days = st.days || st.batch?.days || "";
  const rec = Object.fromEntries(st.attendance.map((r) => [r.date, r.status]));
  const recDates = Object.keys(rec);
  const month = /^\d{4}-\d{2}$/.test(searchParams?.month || "") ? searchParams.month : today.slice(0, 7);
  const cur = summarize(sessionDates(month, days, recDates), rec, from, today, days);

  const hist = [];
  for (let m = from.slice(0, 7); m <= today.slice(0, 7); m = shiftMonth(m, 1)) hist.push({ m, ...summarize(sessionDates(m, days, recDates), rec, from, today, days) });
  hist.reverse();
  const all = hist.reduce((t, h) => ({ p: t.p + h.present, a: t.a + h.absent, y: t.y + h.pending, n: t.n + h.total }), { p: 0, a: 0, y: 0, n: 0 });
  const allPct = all.n ? Math.round((all.p / all.n) * 100) : null;

  const calData = {};
  for (const c of cur.cells) if (c.s !== "NA") calData[c.d] = { tone: CLS[c.s], text: TXT[c.s], title: LABEL[c.s] };

  const info = [["Subject", st.subject || st.batch?.subject], ["Lesson time", st.time || st.batch?.time], ["Phone", st.phone], ["Guardian", st.guardian && `${st.guardian}${st.guardianPhone ? ` · ${st.guardianPhone}` : ""}`], ["School / grade", st.school]].filter(([, v]) => v);

  return (
    <>
      <header className="ph"><p className="crumb"><Link href="/students">All students</Link> › {st.name}</p></header>

      <section className="card prof">
        <div className="row between wrapx">
          <div className="row gap">
            <span className="avatar lg">{initials(st.name)}</span>
            <div><h1>{st.name}</h1><p className="muted">Joined {fmtDate(from)}</p></div>
          </div>
          <div className="row gap"><PrintButton /><div className="tile rate"><b>{allPct === null ? "–" : `${allPct}%`}</b><span>Overall rate</span></div></div>
        </div>
        <dl className="info">{info.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        {st.notes && <p className="note">{st.notes}</p>}
        {!st.subject && <p className="warn">Set this student’s subject in “Edit profile” to keep their lesson record organized.</p>}
      </section>

      <section className="tiles">
        <div className="tile g"><b>{cur.present}</b><span>Studied</span></div>
        <div className="tile r"><b>{cur.absent}</b><span>Didn’t study</span></div>
        <div className="tile y"><b>{cur.pending}</b><span>Not yet</span></div>
        <div className="tile"><b>{cur.pct === null ? "–" : `${cur.pct}%`}</b><span>{monthLabel(month)}</span></div>
      </section>

      <div className="two">
        <section className="card">
          <div className="row between">
            <h2>{monthLabel(month)}</h2>
            <div className="row gap noprint">
              <Link className="btn ghost sm" href={`?month=${shiftMonth(month, -1)}`} aria-label="Previous month">‹</Link>
              <Link className="btn ghost sm" href={`?month=${shiftMonth(month, 1)}`} aria-label="Next month">›</Link>
            </div>
          </div>
          <Calendar month={month} data={calData} today={today} />
          <div className="legend"><i className="chip g sm">P studied</i><i className="chip r sm">A didn’t</i><i className="chip y sm">– not yet</i></div>
        </section>

        <section className="card">
          <h2>Attendance register</h2>
          <div className="scroll">
            <table className="tbl">
              <thead><tr><th>Date</th><th>Status</th><th className="noprint">Mark</th></tr></thead>
              <tbody>
                {cur.cells.filter((c) => c.s !== "NA").map(({ d, s }) => {
                  const editable = s !== "FUTURE" && windowState(d, st.time || st.batch?.time || "16:00") === "open";
                  return (
                    <tr key={d}>
                      <td>{fmtDate(d)}</td>
                      <td><span className={`chip ${CLS[s]}`}>{LABEL[s]}</span></td>
                      <td className="noprint">{editable ? <DayStatus studentId={st.id} date={d} status={s} />
                        : <span className="muted small">{s === "FUTURE" ? "Opens on the day" : "Locked"}</span>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {!cur.cells.length && <p className="muted pad c">No lessons in this month.</p>}
          </div>
        </section>
      </div>

      <section className="card">
        <h2>Monthly count</h2>
        <div className="scroll">
          <table className="tbl">
            <thead><tr><th>Month</th><th>Lessons</th><th className="g">Present</th><th className="r">Absent</th><th className="y">Not yet</th><th>Rate</th></tr></thead>
            <tbody>
              {hist.map((h) => (
                <tr key={h.m}>
                  <td><Link className="slink" href={`?month=${h.m}`}>{monthLabel(h.m)}</Link></td>
                  <td>{h.total}</td><td className="g">{h.present}</td><td className="r">{h.absent}</td><td className="y">{h.pending}</td>
                  <td><b>{h.pct === null ? "–" : `${h.pct}%`}</b></td>
                </tr>
              ))}
              <tr className="sum"><td>All time</td><td>{all.n}</td><td className="g">{all.p}</td><td className="r">{all.a}</td><td className="y">{all.y}</td><td><b>{allPct === null ? "–" : `${allPct}%`}</b></td></tr>
            </tbody>
          </table>
        </div>
      </section>

      <details className="card add noprint">
        <summary>Edit profile</summary>
        <form action={updateStudent} className="stack">
          <input type="hidden" name="id" value={st.id} />
          <StudentFields student={{ ...st, joined: from }} />
          <button className="btn primary fit">Save profile</button>
        </form>
        <form action={deleteStudent} className="dz">
          <input type="hidden" name="id" value={st.id} /><input type="hidden" name="back" value="/students" />
          <ConfirmButton message={`Delete ${st.name} and all their attendance records? This can’t be undone.`} className="btn ghost danger">Delete this student</ConfirmButton>
        </form>
      </details>
    </>
  );
}
