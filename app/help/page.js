import Link from "next/link";
import { ClipCheck, Users, Chart } from "@/components/Icons";

export const metadata = { title: "Help" };

export default function Help() {
  return (
    <>
      <header className="page-head"><div><h1>How Hajira works</h1><p className="sub">Three things to know. Everything else is a tap away.</p></div></header>

      <div className="help-grid">
        <section className="panel">
          <h2 style={{ marginBottom: 16 }}>Taking attendance</h2>
          <ol className="steps">
            <li><div><b>Open Attendance</b><p>Today’s lessons are listed first. Use the day strip to go back to an earlier day.</p></div></li>
            <li><div><b>Tap Present or Absent</b><p>Marks save by themselves. Tap the same button again to clear a mark.</p></div></li>
            <li><div><b>Save time on busy days</b><p>“Mark as present” fills every student who is not marked yet. Then change the few who were absent. Roll call shows one student at a time and moves on after each tap.</p></div></li>
          </ol>
          <div className="cluster" style={{ marginTop: 20 }}><Link href="/attendance" className="btn btn-primary"><ClipCheck />Open attendance</Link></div>
        </section>

        <section className="panel">
          <h2 style={{ marginBottom: 16 }}>Good to know</h2>
          <div className="faq">
            <details><summary>Why is a day locked?</summary><p>A day can be changed from midnight until 24 hours after the student’s lesson time. After that it is locked so past records stay trustworthy.</p></details>
            <details><summary>What if a student came on a day with no lesson?</summary><p>Open that day in Attendance and expand “Not scheduled this day”. Mark them present and it is recorded as an extra lesson.</p></details>
            <details><summary>How is the attendance percentage worked out?</summary><p>Present lessons divided by all lessons so far. Lessons you have not marked yet count against the percentage until you mark them.</p></details>
            <details><summary>Can I use it on my phone like an app?</summary><p>Yes. On Android Chrome open the menu and choose “Add to Home screen”. On iPhone Safari tap Share, then “Add to Home Screen”.</p></details>
            <details><summary>Where do I change a student’s days or time?</summary><p>Open the student from the Students page and choose Edit profile. Each student has their own subject, days and lesson time.</p></details>
          </div>
        </section>

        <section className="panel">
          <h2 style={{ marginBottom: 16 }}>Keyboard shortcuts</h2>
          <ul className="keys">
            <li><span>Present for the focused student</span><span><kbd>P</kbd> or <kbd>1</kbd></span></li>
            <li><span>Absent for the focused student</span><span><kbd>A</kbd> or <kbd>2</kbd></span></li>
            <li><span>Clear the mark</span><span><kbd>Backspace</kbd></span></li>
            <li><span>Roll call: previous or next student</span><span><kbd>←</kbd> <kbd>→</kbd></span></li>
          </ul>
        </section>

        <section className="panel">
          <h2 style={{ marginBottom: 16 }}>Where to find things</h2>
          <ul className="stack" style={{ gap: 12 }}>
            <li><Link className="link" href="/students"><Users size={18} />Students</Link><p className="muted small">Add students and edit their schedules and contacts.</p></li>
            <li><Link className="link" href="/reports"><Chart size={18} />Reports</Link><p className="muted small">Monthly numbers, a day-by-day chart, and a table you can download or print.</p></li>
          </ul>
        </section>
      </div>
    </>
  );
}
