"use client";
import { useState } from "react";
import { saveStudentDay } from "@/app/actions";
import StatusButtons from "./StatusButtons";

export default function DayStatus({ studentId, date, status }) {
  const [val, setVal] = useState(status);
  const [err, setErr] = useState(null);
  const [busy, setBusy] = useState(false);
  const pick = async (next) => {
    const prev = val;
    setVal(next); setErr(null); setBusy(true);
    try {
      const r = await saveStudentDay(studentId, date, next);
      if (r?.error) { setVal(prev); setErr(r.error); }
    } catch { setVal(prev); setErr("Couldn’t save. Check your connection and try again."); }
    setBusy(false);
  };
  return (
    <div>
      <StatusButtons value={val} onPick={pick} disabled={busy} name={`Attendance for ${date}`} />
      {err && <p className="small bad" role="alert" style={{ marginTop: 6 }}>{err}</p>}
    </div>
  );
}
