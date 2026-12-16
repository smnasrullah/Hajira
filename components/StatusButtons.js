"use client";
import { Check, XIcon, Clock } from "./Icons";

const OPTIONS = [["PRESENT", "Present", "g", Check], ["ABSENT", "Absent", "r", XIcon], ["PENDING", "Not marked", "y", Clock]];
const SHORTCUTS = { "1": "PRESENT", "2": "ABSENT", "3": "PENDING" };

export default function StatusButtons({ value, onPick, disabled, name }) {
  return <div className="opts" role="radiogroup" aria-label={name}>
    {OPTIONS.map(([status, label, tone, Icon], index) => <button key={status} type="button" role="radio" aria-checked={value === status} disabled={disabled} title={`${label} (${index + 1})`} className={`opt ${tone} ${value === status ? "sel" : ""}`} onKeyDown={(event) => { const next = SHORTCUTS[event.key]; if (next) { event.preventDefault(); onPick(next); } }} onClick={() => onPick(status)}><Icon /><span>{label}</span></button>)}
  </div>;
}
