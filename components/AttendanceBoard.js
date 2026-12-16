"use client";
import { useEffect, useState, useTransition } from "react";
import { saveAttendance } from "@/app/actions";
import StatusButtons from "./StatusButtons";
import { Search } from "./Icons";

const initials = (n) => n.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
const BADGE = { PRESENT: ["g", "Studied"], ABSENT: ["r", "Didn’t study"], PENDING: ["y", "Not yet"] };

export default function AttendanceBoard({ batchId, date, students, editable }) {
  const init = Object.fromEntries(students.map((s) => [s.id, s.status]));
  const [saved, setSaved] = useState(init);
  const [map, setMap] = useState(init);
  const [q, setQ] = useState("");
  const [f, setF] = useState("ALL");
  const [toast, setToast] = useState(null);
  const [busy, start] = useTransition();

  const count = (v) => students.filter((s) => map[s.id] === v).length;
  const dirty = students.filter((s) => map[s.id] !== saved[s.id]).length;
  const marked = students.length - count("PENDING");
  const shown = students.filter((s) => (f === "ALL" || map[s.id] === f) && s.name.toLowerCase().includes(q.trim().toLowerCase()));

  useEffect(() => {
    if (!dirty) return;
    const h = (e) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  const save = () => start(async () => {
    const snapshot = map;
    const r = await saveAttendance(batchId, date, snapshot);
    if (r?.error) setToast({ e: true, t: r.error });
    else { setSaved(snapshot); setToast({ t: "Attendance saved" }); }
  });

  const FILTERS = [["ALL", "All", students.length, ""], ["PRESENT", "Studied", count("PRESENT"), "g"], ["ABSENT", "Didn’t", count("ABSENT"), "r"], ["PENDING", "Not yet", count("PENDING"), "y"]];

  return (
    <div className="board">
      <div className="bhead">
        <div className="row between wrapx">
          <p className="muted small"><b>{marked}</b> of {students.length} students marked</p>
          <label className="search"><Search /><input placeholder="Search student" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search student" /></label>
        </div>
        <div className="prog" aria-hidden="true"><div style={{ width: `${students.length ? (marked / students.length) * 100 : 0}%` }} /></div>
        <div className="filters">
          {FILTERS.map(([v, l, n, c]) => (
            <button key={v} type="button" className={`fbtn ${c} ${f === v ? "on" : ""}`} onClick={() => setF(v)}>{l} <b>{n}</b></button>
          ))}
        </div>
      </div>

      <ul className="srows">
        {shown.map((s) => {
          const st = map[s.id];
          return (
            <li key={s.id} className={`srow ${BADGE[st][0]}`}>
              <span className="avatar">{initials(s.name)}</span>
              <span className="sn">{s.name}</span>
              {editable
                ? <StatusButtons value={st} onPick={(v) => setMap((m) => ({ ...m, [s.id]: v }))} name={`Attendance for ${s.name}`} />
                : <span className={`chip ${BADGE[st][0]}`}>{BADGE[st][1]}</span>}
            </li>
          );
        })}
      </ul>
      {!shown.length && <p className="muted pad">No students match your search or filter.</p>}

      {editable && (
        <div className="savebar">
          <span className={dirty ? "unsaved" : "muted"}>{dirty ? `${dirty} unsaved change${dirty > 1 ? "s" : ""}` : "All changes saved"}</span>
          <div className="row gap">
            <button type="button" className="btn ghost" onClick={() => setMap(Object.fromEntries(students.map((s) => [s.id, "PRESENT"])))}>Mark all studied</button>
            <button type="button" className="btn primary" disabled={!dirty || busy} onClick={save}>{busy ? "Saving…" : "Save attendance"}</button>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.e ? "e" : ""}`} role="status">{toast.t}</div>}
    </div>
  );
}
