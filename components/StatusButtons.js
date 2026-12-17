"use client";
import { Check, XIcon } from "./Icons";

const KEYS = { "1": "PRESENT", p: "PRESENT", P: "PRESENT", "2": "ABSENT", a: "ABSENT", A: "ABSENT", "3": "PENDING", u: "PENDING", U: "PENDING", Backspace: "PENDING", Delete: "PENDING" };

// Two big buttons. Tapping the selected one again clears the mark ("Not marked").
export default function StatusButtons({ value, onPick, disabled, name }) {
  const toggle = (status) => onPick(value === status ? "PENDING" : status);
  const onKey = (event) => {
    const next = KEYS[event.key];
    if (next && !event.metaKey && !event.ctrlKey && !event.altKey) { event.preventDefault(); onPick(next); }
  };
  return (
    <div className="marks" role="group" aria-label={name} onKeyDown={onKey}>
      <button type="button" className="mark p" aria-pressed={value === "PRESENT"} disabled={disabled} onClick={() => toggle("PRESENT")}><Check /><span className="lbl">Present</span></button>
      <button type="button" className="mark a" aria-pressed={value === "ABSENT"} disabled={disabled} onClick={() => toggle("ABSENT")}><XIcon /><span className="lbl">Absent</span></button>
    </div>
  );
}
