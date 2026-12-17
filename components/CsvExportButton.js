"use client";
import { Download } from "./Icons";

export default function CsvExportButton({ filename, columns, rows, label = "Download CSV" }) {
  function download() {
    const esc = (value) => {
      const text = String(value ?? "");
      const safe = /^[\s]*[=+@-]/.test(text) ? `'${text}` : text; // stop spreadsheet formula injection
      return `"${safe.replaceAll('"', '""')}"`;
    };
    const csv = [columns.map((c) => esc(c.label)).join(","), ...rows.map((r) => columns.map((c) => esc(r[c.key])).join(","))].join("\r\n");
    const url = URL.createObjectURL(new Blob(["﻿", csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    URL.revokeObjectURL(url);
  }
  return <button type="button" className="btn btn-sm noprint" onClick={download}><Download size={18} />{label}</button>;
}
