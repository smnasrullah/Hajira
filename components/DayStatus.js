"use client";
import { useState, useTransition } from "react";
import { saveAttendance } from "@/app/actions";
import StatusButtons from "./StatusButtons";

export default function DayStatus({ batchId, studentId, date, status }) {
  const [val, setVal] = useState(status);
  const [err, setErr] = useState(null);
  const [busy, start] = useTransition();
  const pick = (v) => {
    const prev = val; setVal(v); setErr(null);
    start(async () => {
      const r = await saveAttendance(batchId, date, { [studentId]: v });
      if (r?.error) { setVal(prev); setErr(r.error); }
    });
  };
  return (
    <div>
      <StatusButtons value={val} onPick={pick} disabled={busy} name={`Status for ${date}`} />
      {err && <p className="err small">{err}</p>}
    </div>
  );
}
