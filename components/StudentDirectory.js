"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import CsvExportButton from "@/components/CsvExportButton";

const initials = (name) => name.trim().split(/\s+/).slice(0, 2).map((word) => word[0]).join("").toUpperCase();

export default function StudentDirectory({ rows, monthLabel }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [sort, setSort] = useState("name");
  const visible = useMemo(() => rows.filter((row) => {
    const matchesQuery = `${row.name} ${row.subject} ${row.phone}`.toLowerCase().includes(query.trim().toLowerCase());
    const matchesStatus = status === "all" || (status === "low" && row.pct !== null && row.pct < 75) || (status === "missing" && !row.subject);
    return matchesQuery && matchesStatus;
  }).sort((a, b) => sort === "rate" ? (a.pct ?? -1) - (b.pct ?? -1) : sort === "absent" ? b.absent - a.absent : a.name.localeCompare(b.name)), [rows, query, status, sort]);
  const exportRows = visible.map((row) => ({ Name: row.name, Subject: row.subject || "Not set", Phone: row.phone || "", Schedule: row.schedule, Sessions: row.total, Present: row.present, Absent: row.absent, Pending: row.pending, Rate: row.pct === null ? "" : `${row.pct}%` }));
  const columns = Object.keys(exportRows[0] || { Name: "" }).map((key) => ({ key, label: key }));
  return <>
    <div className="directory-tools">
      <label className="search directory-search"><span aria-hidden="true">⌕</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search name, subject, phone" aria-label="Search students" /></label>
      <label className="tool-select"><span>Show</span><select className="inp sm" value={status} onChange={(event) => setStatus(event.target.value)}><option value="all">All students</option><option value="low">Below 75% attendance</option><option value="missing">Subject not set</option></select></label>
      <label className="tool-select"><span>Sort</span><select className="inp sm" value={sort} onChange={(event) => setSort(event.target.value)}><option value="name">Name A–Z</option><option value="rate">Lowest rate</option><option value="absent">Most absences</option></select></label>
      <CsvExportButton filename={`hajira-${monthLabel.toLowerCase().replaceAll(" ", "-")}.csv`} columns={columns} rows={exportRows} />
    </div>
    <p className="muted small directory-count">Showing {visible.length} of {rows.length} students</p>
    <div className="scroll"><table className="tbl"><thead><tr><th>Student</th><th>Subject</th><th>Schedule</th><th className="g">Present</th><th className="r">Absent</th><th className="y">Pending</th><th>Rate</th></tr></thead><tbody>{visible.map((row) => <tr key={row.id}><td><Link href={`/students/${row.id}`} className="who"><span className="avatar">{initials(row.name)}</span><b>{row.name}</b></Link></td><td>{row.subject || <span className="muted">Not set</span>}</td><td>{row.schedule}</td><td className="g">{row.present}</td><td className="r">{row.absent}</td><td className="y">{row.pending}</td><td><b className={row.pct !== null && row.pct < 75 ? "rate-low" : ""}>{row.pct === null ? "—" : `${row.pct}%`}</b></td></tr>)}</tbody></table>
      {!visible.length && <div className="empty"><h3>No matching students</h3><p className="muted">Try a different search or filter.</p><button className="btn sm" type="button" onClick={() => { setQuery(""); setStatus("all"); }}>Clear filters</button></div>}
    </div>
  </>;
}
