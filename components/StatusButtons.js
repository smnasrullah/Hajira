"use client";
import { Check, XIcon, Clock } from "./Icons";

const OPTS = [["PRESENT", "Studied", "g", Check], ["ABSENT", "Didn’t", "r", XIcon], ["PENDING", "Not yet", "y", Clock]];

export default function StatusButtons({ value, onPick, disabled, name }) {
  return (
    <div className="opts" role="radiogroup" aria-label={name}>
      {OPTS.map(([v, l, c, I]) => (
        <button key={v} type="button" role="radio" aria-checked={value === v} disabled={disabled}
          className={`opt ${c} ${value === v ? "sel" : ""}`} onClick={() => onPick(v)}>
          <I /><span>{l}</span>
        </button>
      ))}
    </div>
  );
}
