"use client";
import { useEffect, useState, useTransition } from "react";
import { saveStudentAttendance } from "@/app/actions";
import StatusButtons from "./StatusButtons";
import { Search } from "./Icons";

const initials = (name) => name.trim().split(/\s+/).slice(0, 2).map((word) => word[0]).join("").toUpperCase();
const STATUS = { PRESENT: ["g", "Present"], ABSENT: ["r", "Absent"], PENDING: ["y", "Not marked"] };

export default function AttendanceBoard({ date, students, editable = true }) {
  const initial = Object.fromEntries(students.map((student) => [student.id, student.status]));
  const [saved, setSaved] = useState(initial);
  const [values, setValues] = useState(initial);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("ALL");
  const [toast, setToast] = useState(null);
  const [busy, start] = useTransition();
  const count = (status) => students.filter((student) => values[student.id] === status).length;
  const dirty = students.filter((student) => student.editable !== false && values[student.id] !== saved[student.id]).length;
  const marked = students.length - count("PENDING");
  const shown = students.filter((student) => (filter === "ALL" || (filter === "SCHEDULED" ? student.scheduled : values[student.id] === filter)) && `${student.name} ${student.subject || ""}`.toLowerCase().includes(query.trim().toLowerCase()));

  useEffect(() => {
    if (!dirty) return;
    const handler = (event) => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(timer);
  }, [toast]);

  const save = () => start(async () => {
    const snapshot = Object.fromEntries(students.filter((student) => student.editable !== false).map((student) => [student.id, values[student.id]]));
    const result = await saveStudentAttendance(date, snapshot);
    if (result?.error) setToast({ error: true, text: result.error });
    else { setSaved((current) => ({ ...current, ...snapshot })); setToast({ text: "Attendance saved" }); }
  });
  const filters = [["ALL", "All", students.length], ["SCHEDULED", "Scheduled", students.filter((student) => student.scheduled).length], ["PRESENT", "Present", count("PRESENT")], ["ABSENT", "Absent", count("ABSENT")], ["PENDING", "Not marked", count("PENDING")]];

  return <div className="board">
    <div className="bhead"><div className="row between wrapx"><p className="muted small"><b>{marked}</b> of {students.length} students marked</p><label className="search"><Search /><input placeholder="Search student or subject" value={query} onChange={(event) => setQuery(event.target.value)} aria-label="Search student or subject" /></label></div>
      <div className="prog" aria-hidden="true"><div style={{ width: `${students.length ? marked / students.length * 100 : 0}%` }} /></div>
      <div className="filters">{filters.map(([value, label, number]) => <button key={value} type="button" className={`fbtn ${filter === value ? "on" : ""}`} onClick={() => setFilter(value)}>{label} <b>{number}</b></button>)}</div>
      <p className="shortcut-hint">Quick mark: focus a student’s status buttons, then press 1 Present · 2 Absent · 3 Not marked.</p>
    </div>
    <ul className="srows">{shown.map((student) => {
      const status = values[student.id];
      return <li key={student.id} className={`srow ${STATUS[status][0]}`}><span className="avatar">{initials(student.name)}</span><span className="sn">{student.name}<small className="subject-line">{student.subject || "Subject not set"}{student.scheduled ? " · Scheduled" : ""}</small></span>
        {editable && student.editable !== false ? <StatusButtons value={status} onPick={(next) => setValues((current) => ({ ...current, [student.id]: next }))} name={`Attendance for ${student.name}`} /> : <span className={`chip ${STATUS[status][0]}`}>{STATUS[status][1]}</span>}
      </li>;
    })}</ul>
    {!shown.length && <p className="muted pad">No students match your search or filter.</p>}
    {editable && students.some((student) => student.editable !== false) && <div className="savebar"><span className={dirty ? "unsaved" : "muted"}>{dirty ? `${dirty} unsaved change${dirty > 1 ? "s" : ""}` : "All changes saved"}</span><div className="row gap"><button type="button" className="btn ghost" onClick={() => setValues((current) => ({ ...current, ...Object.fromEntries(students.filter((student) => student.editable !== false).map((student) => [student.id, "PRESENT"])) }))}>Mark all present</button><button type="button" className="btn primary" disabled={!dirty || busy} onClick={save}>{busy ? "Saving…" : "Save attendance"}</button></div></div>}
    {toast && <div className={`toast ${toast.error ? "e" : ""}`} role="status">{toast.text}</div>}
  </div>;
}
