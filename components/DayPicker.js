import { parseDays, DAYS } from "@/lib/time";

export default function DayPicker({ value = "" }) {
  const set = parseDays(value);
  return (
    <div className="days" role="group" aria-label="Weekly lesson days">
      {DAYS.map((d) => (
        <label key={d.v} className="daypick">
          <input type="checkbox" name="days" value={d.v} defaultChecked={set.has(d.v)} />
          <span>{d.l}</span>
        </label>
      ))}
    </div>
  );
}
