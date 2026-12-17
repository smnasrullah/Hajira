"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { saveStudentAttendance } from "@/app/actions";
import StatusButtons from "./StatusButtons";
import { Search, Check, XIcon, Lock, List, Mic, Undo, Left, Right, Chevron, Sparkle } from "./Icons";

const initials = (name) => name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
const LABEL = { PRESENT: "Present", ABSENT: "Absent", PENDING: "Not marked" };
const TONE = { PRESENT: "ok", ABSENT: "bad", PENDING: "warn" };
const SAVE_DELAY = 500;

export default function AttendanceBoard({ date, students }) {
  const [values, setValues] = useState(() => Object.fromEntries(students.map((s) => [s.id, s.status])));
  const valuesRef = useRef(values);
  const dirty = useRef(new Set());
  const timer = useRef(null);
  const inflight = useRef(false);
  const [sync, setSync] = useState("saved"); // saved | pending | saving | error
  const [syncError, setSyncError] = useState("");
  const [view, setView] = useState("list");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("ALL");
  const [fresh, setFresh] = useState(null);
  const [toast, setToast] = useState(null);
  const [step, setStep] = useState(0);

  const editableRows = useMemo(() => students.filter((s) => s.editable), [students]);
  const queue = useMemo(() => editableRows.filter((s) => s.expected), [editableRows]);
  const main = students.filter((s) => s.expected);
  const others = students.filter((s) => !s.expected);

  // ---- saving: debounce, one request at a time, retry on failure ----
  const flush = useCallback(async () => {
    clearTimeout(timer.current);
    if (inflight.current) return;
    const ids = [...dirty.current];
    if (!ids.length) { setSync("saved"); return; }
    inflight.current = true;
    setSync("saving");
    const snapshot = Object.fromEntries(ids.map((id) => [id, valuesRef.current[id]]));
    dirty.current.clear();
    let result;
    try { result = await saveStudentAttendance(date, snapshot); }
    catch { result = { error: "No connection. Your marks are kept here and will be sent when you retry." }; }
    inflight.current = false;
    if (result?.error) {
      ids.forEach((id) => dirty.current.add(id));
      setSyncError(result.error); setSync("error");
      return;
    }
    // anything changed again while this request was running goes out next
    for (const id of ids) if (valuesRef.current[id] !== snapshot[id]) dirty.current.add(id);
    if (dirty.current.size) flush(); else setSync("saved");
  }, [date]);

  const setStatus = useCallback((id, status) => {
    valuesRef.current = { ...valuesRef.current, [id]: status };
    setValues(valuesRef.current);
    dirty.current.add(id);
    setSync((s) => (s === "saving" ? s : "pending"));
    clearTimeout(timer.current);
    timer.current = setTimeout(flush, SAVE_DELAY);
    setFresh(id);
  }, [flush]);

  useEffect(() => { if (!fresh) return; const t = setTimeout(() => setFresh(null), 600); return () => clearTimeout(t); }, [fresh]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 7000); return () => clearTimeout(t); }, [toast]);
  useEffect(() => {
    const unsaved = sync !== "saved";
    const warn = (e) => { if (unsaved) { e.preventDefault(); e.returnValue = ""; } };
    const hide = () => { if (document.visibilityState === "hidden" && dirty.current.size) flush(); };
    window.addEventListener("beforeunload", warn);
    document.addEventListener("visibilitychange", hide);
    return () => { window.removeEventListener("beforeunload", warn); document.removeEventListener("visibilitychange", hide); };
  }, [sync, flush]);
  useEffect(() => () => clearTimeout(timer.current), []);

  // ---- numbers ----
  const inScope = students.filter((s) => s.expected || values[s.id] !== "PENDING");
  const count = (status) => inScope.filter((s) => values[s.id] === status).length;
  const total = inScope.length;
  const done = total - count("PENDING");
  const unmarkedEditable = queue.filter((s) => values[s.id] === "PENDING");

  const markAllPresent = () => {
    const ids = unmarkedEditable.map((s) => s.id);
    if (!ids.length) return;
    ids.forEach((id) => setStatus(id, "PRESENT"));
    setFresh(null);
    setToast({ text: `${ids.length} marked present`, undo: () => { ids.forEach((id) => setStatus(id, "PENDING")); setFresh(null); setToast(null); } });
  };

  // ---- list filtering ----
  const q = query.trim().toLowerCase();
  const matches = (s) => (!q || `${s.name} ${s.subject}`.toLowerCase().includes(q)) && (filter === "ALL" || values[s.id] === filter);
  const shownMain = main.filter(matches);
  const shownOthers = filter === "ALL" ? others.filter(matches) : [];
  const filters = [["ALL", "All", main.length], ["PENDING", "Not marked", main.filter((s) => values[s.id] === "PENDING").length], ["PRESENT", "Present", main.filter((s) => values[s.id] === "PRESENT").length], ["ABSENT", "Absent", main.filter((s) => values[s.id] === "ABSENT").length]];

  const row = (s) => {
    const status = values[s.id];
    return (
      <li key={s.id} className="line" data-status={status} data-fresh={fresh === s.id ? "" : undefined}>
        <span className="avatar" aria-hidden="true">{initials(s.name)}</span>
        <div className="who">
          <b><Link href={`/students/${s.id}`}>{s.name}</Link></b>
          <small><span>{s.subject || "No subject"}</span><span>{s.timeLabel}</span></small>
        </div>
        {s.editable
          ? <StatusButtons value={status} onPick={(next) => setStatus(s.id, next)} name={`Attendance for ${s.name}`} />
          : <span className="cluster line-end"><span className={`chip ${TONE[status]}`}>{LABEL[status]}</span><span className="locked"><Lock size={15} />{s.state === "future" ? "Opens on the day" : "Locked"}</span></span>}
      </li>
    );
  };

  return (
    <div className="board">
      <div className="panel">
        <div className="board-summary">
          <div>
            <p className="big num">{done} <span>of {total} marked</span></p>
            <div className="meter" style={{ marginTop: 10 }} role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done} aria-label="Attendance marked"><span style={{ width: `${total ? (done / total) * 100 : 0}%` }} /></div>
          </div>
          <div className="counts">
            <span className="chip ok"><Check /> {count("PRESENT")} present</span>
            <span className="chip bad"><XIcon /> {count("ABSENT")} absent</span>
            <span className="chip warn">{count("PENDING")} not marked</span>
          </div>
        </div>
        {editableRows.length > 0 && (
          <div className="seg" role="group" aria-label="View" style={{ marginTop: 4 }}>
            <button type="button" aria-pressed={view === "list"} onClick={() => setView("list")}><List size={18} />List</button>
            <button type="button" aria-pressed={view === "roll"} disabled={!queue.length} onClick={() => { const i = queue.findIndex((s) => values[s.id] === "PENDING"); setStep(i === -1 ? 0 : i); setView("roll"); }}><Mic size={18} />Roll call</button>
          </div>
        )}
      </div>

      {view === "list" ? (
        <>
          <div className="board-tools">
            {students.length > 6 && <label className="search"><Search size={18} /><input className="input" placeholder="Search by name or subject" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search students" /></label>}
            <div className="seg" role="group" aria-label="Filter">
              {filters.map(([v, l, n]) => <button key={v} type="button" aria-pressed={filter === v} onClick={() => setFilter(v)}>{l} <b>{n}</b></button>)}
            </div>
          </div>
          <div className="panel lines-card">
            {main.length > 0 && <div className="group-label"><span>Lessons on this day</span><span className="num muted">{shownMain.length}</span></div>}
            {shownMain.length ? <ul className="lines">{shownMain.map(row)}</ul> : main.length ? <p className="muted" style={{ padding: 20 }}>No students match. <button type="button" className="link" style={{ background: "none", border: 0, padding: 0 }} onClick={() => { setQuery(""); setFilter("ALL"); }}>Clear search and filter</button></p> : <p className="muted" style={{ padding: 20 }}>No lessons are scheduled for this day. Use the list below to record an extra lesson.</p>}
            {others.length > 0 && filter === "ALL" && (
              <details className="group" open={!!q}>
                <summary className="group-label"><span>Not scheduled this day ({others.length}). Open to record an extra lesson.</span><Chevron className="caret" size={18} /></summary>
                <ul className="lines">{shownOthers.map(row)}</ul>
              </details>
            )}
          </div>
        </>
      ) : (
        <RollCall queue={queue} values={values} setStatus={setStatus} step={step} setStep={setStep} leave={() => setView("list")} />
      )}

      {editableRows.length > 0 && (
        <div className="dock">
          <span className="sync" data-s={sync} role="status" aria-live="polite">
            <i className="pip" />
            {sync === "saved" && "All changes saved"}{sync === "pending" && "Saving…"}{sync === "saving" && "Saving…"}{sync === "error" && syncError}
          </span>
          <span className="cluster">
            {sync === "error" && <button type="button" className="btn btn-primary" onClick={flush}>Try again</button>}
            {view === "list" && <button type="button" className="btn btn-primary" disabled={!unmarkedEditable.length} onClick={markAllPresent}><Sparkle size={18} />{unmarkedEditable.length ? `Mark ${unmarkedEditable.length} not marked as present` : "Everyone is marked"}</button>}
          </span>
        </div>
      )}

      {toast && <div className="toast" role="status"><span>{toast.text}</span>{toast.undo && <button type="button" onClick={toast.undo}><Undo size={16} /> Undo</button>}</div>}
    </div>
  );
}

function RollCall({ queue, values, setStatus, step, setStep, leave }) {
  const advance = useRef(null);
  useEffect(() => () => clearTimeout(advance.current), []);
  const nextFrom = (from) => { for (let j = from + 1; j < queue.length; j++) if (values[queue[j].id] === "PENDING") return j; return queue.length; };
  const done = step >= queue.length;
  const s = queue[step];

  const pick = useCallback((status) => {
    if (!s) return;
    setStatus(s.id, status);
    clearTimeout(advance.current);
    if (status !== "PENDING") advance.current = setTimeout(() => setStep(nextFrom(step)), 260);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s, step, values]);

  useEffect(() => {
    const onKey = (e) => {
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "ArrowLeft") { setStep(Math.max(0, step - 1)); }
      else if (e.key === "ArrowRight" || e.key === " ") { if (e.key === " " && /^(BUTTON|A)$/.test(e.target.tagName)) return; e.preventDefault(); setStep(Math.min(queue.length, step + 1)); }
      else if (!done && (e.key === "p" || e.key === "P" || e.key === "1")) pick("PRESENT");
      else if (!done && (e.key === "a" || e.key === "A" || e.key === "2")) pick("ABSENT");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [step, queue.length, done, pick, setStep]);

  const marked = queue.filter((x) => values[x.id] !== "PENDING").length;
  const present = queue.filter((x) => values[x.id] === "PRESENT").length;
  const absent = queue.filter((x) => values[x.id] === "ABSENT").length;
  const firstOpen = queue.findIndex((x) => values[x.id] === "PENDING");

  if (done) {
    return (
      <div className="panel roll" style={{ marginTop: 14 }}>
        <span className="done-art"><Check size={34} /></span>
        <h2>{firstOpen === -1 ? "Roll call finished" : "End of the list"}</h2>
        <p className="meta">{present} present, {absent} absent{firstOpen !== -1 ? `, ${queue.length - marked} not marked` : ""}.</p>
        <div className="nav-row">
          {firstOpen !== -1 && <button type="button" className="btn btn-primary" onClick={() => setStep(firstOpen)}>Go to first not marked</button>}
          <button type="button" className="btn" onClick={() => setStep(queue.length - 1)}><Left size={18} />Back</button>
          <button type="button" className={`btn ${firstOpen === -1 ? "btn-primary" : ""}`} onClick={leave}>Review list</button>
        </div>
      </div>
    );
  }
  const status = values[s.id];
  return (
    <div className="panel roll" style={{ marginTop: 14 }} data-fresh>
      <p className="count num">Student {step + 1} of {queue.length}</p>
      <div className="meter" aria-hidden="true"><span style={{ width: `${(marked / queue.length) * 100}%` }} /></div>
      <span className="avatar" aria-hidden="true">{initials(s.name)}</span>
      <h2>{s.name}</h2>
      <p className="meta">{s.subject || "No subject"} at {s.timeLabel}</p>
      {status !== "PENDING" && <span className={`chip ${TONE[status]}`} style={{ marginTop: 6 }}>Marked {LABEL[status].toLowerCase()}</span>}
      <div className="marks" role="group" aria-label={`Attendance for ${s.name}`}>
        <button type="button" className="mark p" aria-pressed={status === "PRESENT"} onClick={() => pick(status === "PRESENT" ? "PENDING" : "PRESENT")}><Check /><span className="lbl">Present</span></button>
        <button type="button" className="mark a" aria-pressed={status === "ABSENT"} onClick={() => pick(status === "ABSENT" ? "PENDING" : "ABSENT")}><XIcon /><span className="lbl">Absent</span></button>
      </div>
      <div className="nav-row">
        <button type="button" className="btn btn-quiet" disabled={step === 0} onClick={() => setStep(step - 1)}><Left size={18} />Back</button>
        <button type="button" className="btn btn-quiet" onClick={() => setStep(step + 1)}>Skip<Right size={18} /></button>
      </div>
      <p className="kbd">Keyboard: <kbd>P</kbd> present, <kbd>A</kbd> absent, <kbd>←</kbd> <kbd>→</kbd> move</p>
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
