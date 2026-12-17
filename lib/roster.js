import { isClassDay, windowState, studentFrom, fmtTime } from "./time";

// A student's own schedule wins; old batch values are only a fallback for imported data.
export const daysOf = (s) => s.days || s.batch?.days || "";
export const timeOf = (s) => s.time || s.batch?.time || "16:00";
export const subjectOf = (s) => s.subject || s.batch?.subject || "";

/**
 * One row per student who had joined by `date`.
 * expected = scheduled that day, or already has a mark (an extra lesson).
 * `students` must include an `attendance` array containing that date's record.
 */
export function dayRows(students, date) {
  return students
    .filter((s) => studentFrom(s) <= date)
    .map((s) => {
      const rec = s.attendance.find((a) => a.date === date);
      const status = rec?.status || "PENDING";
      const time = timeOf(s);
      const scheduled = isClassDay(date, daysOf(s));
      const state = windowState(date, time);
      return {
        id: s.id, name: s.name, subject: subjectOf(s), time, timeLabel: fmtTime(time),
        status, scheduled, expected: scheduled || status !== "PENDING", state, editable: state === "open",
      };
    });
}

export const marked = (rows) => rows.filter((r) => r.expected && r.status !== "PENDING").length;
export const expectedCount = (rows) => rows.filter((r) => r.expected).length;
