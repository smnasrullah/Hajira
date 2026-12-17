import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { todayStr, sessionDates, shiftMonth, summarize, studentFrom, monthLabel, fmtDate, dayName, dayNum, windowState, initials, fmtTime, DAYS, parseDays } from "@/lib/time";
import { daysOf, timeOf, subjectOf } from "@/lib/roster";
import { updateStudent, deleteStudent } from "../../actions";
import DayStatus from "@/components/DayStatus";
import Calendar from "@/components/Calendar";
import StudentFields from "@/components/StudentFields";
import ConfirmButton from "@/components/ConfirmButton";
import SubmitButton from "@/components/SubmitButton";
import PrintButton from "@/components/PrintButton";
import { Left, Right, Phone, Lock, Chevron, Alert } from "@/components/Icons";

export const dynamic = "force-dynamic";

const LABEL = { PRESENT: "Present", ABSENT: "Absent", PENDING: "Not marked", FUTURE: "Upcoming" };
const CHIP = { PRESENT: "ok", ABSENT: "bad", PENDING: "warn", FUTURE: "" };
const CAL = { PRESENT: ["g", "P"], ABSENT: ["r", "A"], PENDING: ["y", "–"], FUTURE: ["f", ""] };

export async function generateMetadata({ params }) {
  const st = await db.student.findUnique({ where: { id: params.id }, select: { name: true } }).catch(() => null);
  return { title: st?.name || "Student" };
}

export default async function StudentPage({ params, searchParams }) {
  requireAuth();
  const st = await db.student.findUnique({ where: { id: params.id }, include: { batch: true, attendance: true } });
  if (!st) notFound();

  const today = todayStr();
  const from = studentFrom(st);
  const days = daysOf(st);
  const time = timeOf(st);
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
  for (const c of cur.cells) if (c.s !== "NA") calData[c.d] = { tone: CAL[c.s][0], text: CAL[c.s][1], title: LABEL[c.s] };
  const shown = cur.cells.filter((c) => c.s !== "NA");
  // newest lesson first; upcoming ones go last so today’s marks stay at the top
  const lessons = [...shown.filter((c) => c.s !== "FUTURE").reverse(), ...shown.filter((c) => c.s === "FUTURE")];
  const dayLabels = DAYS.filter((d) => parseDays(days).has(d.v)).map((d) => d.l);
  const tel = (n) => `tel:${String(n).replace(/[^\d+]/g, "")}`;
  const rateTone = (p) => (p === null ? "" : p >= 75 ? "ok" : "bad");

  return (
    <>
      <nav className="crumbs" aria-label="Breadcrumb"><Link href="/students"><Left size={16} />All students</Link></nav>

      <section className="panel">
        <div className="profile-top">
          <span className="avatar lg" aria-hidden="true">{initials(st.name)}</span>
          <div className="grow">
            <h1>{st.name}</h1>
            <p className="muted">{subjectOf(st) || "No subject yet"}. {dayLabels.length ? `${dayLabels.join(", ")} at ${fmtTime(time)}` : "No weekly days"}.</p>
          </div>
          <div className="cluster noprint">
            {st.phone && <a className="btn btn-sm" href={tel(st.phone)}><Phone size={18} />Call student</a>}
            {st.guardianPhone && <a className="btn btn-sm" href={tel(st.guardianPhone)}><Phone size={18} />Call guardian</a>}
            <PrintButton label="Print report" />
          </div>
        </div>
        <dl className="facts">
          <div><dt>Overall attendance</dt><dd className={rateTone(allPct)}>{allPct === null ? "No lessons yet" : `${allPct}% (${all.p} of ${all.n} lessons)`}</dd></div>
          <div><dt>First lesson</dt><dd>{fmtDate(from)}</dd></div>
          {st.school && <div><dt>School or class</dt><dd>{st.school}</dd></div>}
          {st.phone && <div><dt>Student phone</dt><dd><a href={tel(st.phone)}>{st.phone}</a></dd></div>}
          {st.guardian && <div><dt>Guardian</dt><dd>{st.guardian}{st.guardianPhone && <> <a href={tel(st.guardianPhone)}>{st.guardianPhone}</a></>}</dd></div>}
        </dl>
        {st.notes && <p className="note">{st.notes}</p>}
        {!subjectOf(st) && <p className="banner warn" style={{ marginTop: 16 }}><Alert /><span>Add a subject in <b>Edit profile</b> below so this student’s lessons are easy to tell apart.</span></p>}
      </section>

      <section className="stats" style={{ marginTop: 22 }} aria-label={`${monthLabel(month)} summary`}>
        <div className="stat ok"><b>{cur.present}</b><span>Present</span></div>
        <div className="stat bad"><b>{cur.absent}</b><span>Absent</span></div>
        <div className="stat warn"><b>{cur.pending}</b><span>Not marked</span></div>
        <div className={`stat ${rateTone(cur.pct)}`}><b>{cur.pct === null ? "–" : `${cur.pct}%`}</b><span>{monthLabel(month)}</span></div>
      </section>

      <div className="two-col">
        <section className="panel">
          <div className="panel-head">
            <h2>{monthLabel(month)}</h2>
            <div className="cluster noprint" style={{ gap: 4 }}>
              <Link className="btn btn-sm btn-icon btn-quiet" href={`?month=${shiftMonth(month, -1)}`} aria-label="Previous month" scroll={false}><Left size={18} /></Link>
              <Link className="btn btn-sm btn-icon btn-quiet" href={`?month=${shiftMonth(month, 1)}`} aria-label="Next month" scroll={false}><Right size={18} /></Link>
            </div>
          </div>
          <Calendar month={month} data={calData} today={today} />
          <div className="legend"><span className="chip ok">P present</span><span className="chip bad">A absent</span><span className="chip warn">– not marked</span></div>
        </section>

        <section className="panel">
          <div className="panel-head"><h2>Lessons in {monthLabel(month)}</h2><span className="hint noprint">Fix a mark within 24 hours of the lesson</span></div>
          {lessons.length ? (
            <div className="table-wrap"><ul className="lines">
              {lessons.map(({ d, s }) => {
                const open = s !== "FUTURE" && windowState(d, time) === "open";
                return (
                  <li key={d} className="line" data-status={s === "PRESENT" || s === "ABSENT" ? s : undefined}>
                    <span className="datebox"><b>{dayNum(d)}</b><small>{dayName(d)}</small></span>
                    <div className="who"><span className={`chip ${CHIP[s]}`}>{LABEL[s]}</span></div>
                    <span className="noprint line-end">{open ? <DayStatus studentId={st.id} date={d} status={s} /> : <span className="locked"><Lock size={15} />{s === "FUTURE" ? "Opens on the day" : "Locked"}</span>}</span>
                  </li>
                );
              })}
            </ul></div>
          ) : <p className="muted">No lessons in this month.</p>}
        </section>
      </div>

      <section className="panel" style={{ marginTop: 22 }}>
        <div className="panel-head"><h2>Month by month</h2></div>
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Month</th><th className="r">Lessons</th><th className="r">Present</th><th className="r">Absent</th><th className="r">Not marked</th><th className="r">Attendance</th></tr></thead>
            <tbody>
              {hist.map((h) => (
                <tr key={h.m}>
                  <td><Link className="link" href={`?month=${h.m}`}>{monthLabel(h.m)}</Link></td>
                  <td className="r num">{h.total}</td><td className="r num ok">{h.present}</td><td className="r num bad">{h.absent}</td><td className="r num warn">{h.pending}</td>
                  <td className="r num"><b>{h.pct === null ? "–" : `${h.pct}%`}</b></td>
                </tr>
              ))}
              <tr className="sum"><td>All time</td><td className="r num">{all.n}</td><td className="r num">{all.p}</td><td className="r num">{all.a}</td><td className="r num">{all.y}</td><td className="r num">{allPct === null ? "–" : `${allPct}%`}</td></tr>
            </tbody>
          </table>
        </div>
      </section>

      <details className="panel details-panel noprint" style={{ marginTop: 22 }}>
        <summary>Edit profile<Chevron className="caret" /></summary>
        <form action={updateStudent} className="stack" style={{ marginTop: 0 }}>
          <input type="hidden" name="id" value={st.id} />
          <StudentFields student={{ ...st, joined: from, subject: st.subject || st.batch?.subject }} />
          <div className="form-actions"><SubmitButton>Save changes</SubmitButton></div>
        </form>
        <form action={deleteStudent} className="danger-zone">
          <input type="hidden" name="id" value={st.id} /><input type="hidden" name="back" value="/students" />
          <p className="small muted" style={{ marginBottom: 12 }}>Deleting removes this student and all of their attendance. This can’t be undone.</p>
          <ConfirmButton message={`Delete ${st.name} and all their attendance records? This can’t be undone.`} className="btn btn-danger" pending="Deleting…">Delete this student</ConfirmButton>
        </form>
      </details>
    </>
  );
}
