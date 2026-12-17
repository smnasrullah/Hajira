"use client";
import { Print } from "./Icons";

export default function PrintButton({ label = "Print" }) {
  return <button type="button" className="btn btn-sm noprint" onClick={() => window.print()}><Print size={18} />{label}</button>;
}
