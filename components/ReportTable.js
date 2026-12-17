"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import CsvExportButton from "./CsvExportButton";
import PrintButton from "./PrintButton";

const initials = (name) => name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
const tone = (pct) => (pct === null ? "" : pct >= 75 ? "" : pct >= 50 ? "warn" : "bad");
const COLS = [["name", "Student"], ["subject", "Subject"], ["total", "Lessons", true], ["present", "Present", true], ["absent", "Absent", true], ["pending", "Not marked", true], ["pct", "Attendance"]];

export default function ReportTable({ rows, monthLabel, filename }) {
  const [sort, setSort] = useState({ key: "name", dir: 1 });
  const sorted = useMemo(() => [...rows].sort((a, b) => {
    const x = a[sort.key] ?? -1, y = b[sort.key] ?? -1;
    return (typeof x === "string" ? x.localeCompare(y) : x - y) * sort.dir;
  }), [rows, sort]);
  const th = (key, label, right) => (
    <th key={key} className={right ? "r" : ""} aria-sort={sort.key === key ? (sort.dir === 1 ? "ascending" : "descending") : "none"}>
      <button type="button" onClick={() => setSort((s) => ({ key, dir: s.key === key ? -s.dir : key === "name" || key === "subject" ? 1 : -1 }))}>{label}{sort.key === key ? (sort.dir === 1 ? " ↑" : " ↓") : ""}</button>
    </th>
  );
  const exportRows = sorted.map((r) => ({ Student: r.name, Subject: r.subject || "", Lessons: r.total, Present: r.present, Absent: r.absent, "Not marked": r.pending, Attendance: r.pct === null ? "" : `${r.pct}%` }));
  return (
    <section className="panel">
      <div className="panel-head">
        <h2>Every student in {monthLabel}</h2>
        <div className="cluster"><CsvExportButton filename={filename} columns={Object.keys(exportRows[0] || { Student: 1 }).map((k) => ({ key: k, label: k }))} rows={exportRows} /><PrintButton /></div>
      </div>
      <div className="table-wrap">
        <table className="table">
          <thead><tr>{COLS.map(([k, l, r]) => th(k, l, r))}</tr></thead>
          <tbody>
            {sorted.map((r) => (
              <tr key={r.id}>
                <td><Link href={`/students/${r.id}`} className="who"><span className="avatar sm">{initials(r.name)}</span>{r.name}</Link></td>
                <td className="hide-sm">{r.subject || <span className="muted">Not set</span>}</td>
                <td className="r num">{r.total}</td><td className="r num ok">{r.present}</td><td className="r num bad">{r.absent}</td><td className="r num warn">{r.pending}</td>
                <td><div className="bar"><div className={`meter ${tone(r.pct)}`}><span style={{ width: `${r.pct ?? 0}%` }} /></div><b>{r.pct === null ? "–" : `${r.pct}%`}</b></div></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
