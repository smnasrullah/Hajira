"use client";
import { useRouter } from "next/navigation";
import { Calendar } from "./Icons";

export default function DateJump({ value, max, base = "/attendance" }) {
  const router = useRouter();
  return (
    <label className="btn btn-sm date-jump" style={{ cursor: "pointer" }}>
      <Calendar size={18} />Pick a date
      <input type="date" value={value} max={max} aria-label="Pick a date"
        onClick={(e) => e.currentTarget.showPicker?.()}
        onChange={(e) => e.target.value && router.push(`${base}?date=${e.target.value}`)} />
    </label>
  );
}
