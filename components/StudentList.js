"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { Search } from "./Icons";

const initials = (name) => name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
const tone = (pct) => (pct === null ? "" : pct >= 75 ? "" : pct >= 50 ? "warn" : "bad");

export default function StudentList({ rows }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [sort, setSort] = useState("name");
  const low = rows.filter((r) => r.pct !== null && r.pct < 75).length;
  const noSubject = rows.filter((r) => !r.subject).length;

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows
      .filter((r) => (!q || `${r.name} ${r.subject} ${r.phone}`.toLowerCase().includes(q)) && (filter === "all" || (filter === "low" && r.pct !== null && r.pct < 75) || (filter === "nosubject" && !r.subject)))
      .sort((a, b) => (sort === "rate" ? (a.pct ?? 101) - (b.pct ?? 101) : sort === "absent" ? b.absent - a.absent : a.name.localeCompare(b.name)));
  }, [rows, query, filter, sort]);

  return (
    <>
      <div className="toolbar">
        <label className="search"><Search size={18} /><input className="input" placeholder="Search by name, subject or phone" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search students" /></label>
        <div className="seg" role="group" aria-label="Filter students">
          <button type="button" aria-pressed={filter === "all"} onClick={() => setFilter("all")}>All <b>{rows.length}</b></button>
          <button type="button" aria-pressed={filter === "low"} onClick={() => setFilter("low")}>Below 75% <b>{low}</b></button>
          {noSubject > 0 && <button type="button" aria-pressed={filter === "nosubject"} onClick={() => setFilter("nosubject")}>No subject <b>{noSubject}</b></button>}
        </div>
        <label className="cluster small muted" style={{ gap: 8 }}>Sort
          <select className="select" value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="name">Name, A to Z</option><option value="rate">Lowest attendance first</option><option value="absent">Most absences first</option>
          </select>
        </label>
      </div>
      {visible.length === 0 ? (
        <div className="panel empty"><h3>No students match</h3><p>Try another name or clear the filter.</p><button type="button" className="btn" onClick={() => { setQuery(""); setFilter("all"); }}>Show all students</button></div>
      ) : (
        <ul className="people">
          {visible.map((r) => (
            <li key={r.id}>
              <Link href={`/students/${r.id}`} className="person">
                <div className="person-top">
                  <span className="avatar">{initials(r.name)}</span>
                  <div style={{ minWidth: 0 }}><h3>{r.name}</h3><p>{r.subject || <span className="warn">No subject yet</span>}</p></div>
                </div>
                <div className="person-days" aria-label={`Lessons on ${r.dayLabels.join(", ") || "no set days"}`}>
                  {r.dayLabels.length ? r.dayLabels.map((d) => <span key={d} className="d">{d}</span>) : <span>No weekly days</span>}
                  <span style={{ marginLeft: 4 }}>{r.timeLabel}</span>
                </div>
                <div className="person-rate">
                  <div className="spread"><small>This month</small><b className={tone(r.pct)}>{r.pct === null ? "No lessons yet" : `${r.pct}%`}</b></div>
                  <div className={`meter ${tone(r.pct)}`}><span style={{ width: `${r.pct ?? 0}%` }} /></div>
                  <small>{r.present} present, {r.absent} absent{r.pending ? `, ${r.pending} not marked` : ""}</small>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
