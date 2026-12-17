// Bangladesh is UTC+6 with no daylight saving.
export const LOCK_HOURS = 24;
const H = 3600 * 1000;

export const todayStr = () => new Date(Date.now() + 6 * H).toISOString().slice(0, 10);
export const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || "");

export function addDays(dateStr, n) {
  const d = new Date(`${dateStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/**
 * "open"   -> can mark now
 * "future" -> class day has not started, cannot mark yet
 * "locked" -> more than 24h after class start, cannot mark anymore
 */
export function windowState(dateStr, time = "00:00") {
  const now = Date.now();
  const open = Date.parse(`${dateStr}T00:00:00+06:00`);
  const close = Date.parse(`${dateStr}T${time}:00+06:00`) + LOCK_HOURS * H;
  if (now < open) return "future";
  if (now > close) return "locked";
  return "open";
}

export const fmtDate = (s) =>
  new Date(`${s}T00:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

// ---- class days & monthly helpers ----
export const DAYS = [{ v: 6, l: "Sat" }, { v: 0, l: "Sun" }, { v: 1, l: "Mon" }, { v: 2, l: "Tue" }, { v: 3, l: "Wed" }, { v: 4, l: "Thu" }, { v: 5, l: "Fri" }];
export const wd = (d) => new Date(`${d}T00:00:00Z`).getUTCDay();
export const dayName = (d) => DAYS.find((x) => x.v === wd(d)).l;
export const parseDays = (s) => new Set((s || "").split(",").filter(Boolean).map(Number));
export const isClassDay = (d, days) => parseDays(days).has(wd(d));
export const joinDate = (createdAt) => new Date(createdAt.getTime() + 6 * H).toISOString().slice(0, 10);
export const monthLabel = (m) => new Date(`${m}-01T00:00:00Z`).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });

export function shiftMonth(m, n) {
  const d = new Date(`${m}-01T00:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + n);
  return d.toISOString().slice(0, 7);
}

export function classDates(month, days) {
  const set = parseDays(days), out = [], d = new Date(`${month}-01T00:00:00Z`);
  while (d.toISOString().slice(0, 7) === month) {
    if (set.has(d.getUTCDay())) out.push(d.toISOString().slice(0, 10));
    d.setUTCDate(d.getUTCDate() + 1);
  }
  return out;
}

// Per-student month summary. Class days up to today with no record count as "pending".
export function sessionDates(month, days, recDates = []) {
  return [...new Set([...classDates(month, days), ...recDates.filter((d) => d.startsWith(month))])].sort();
}

export function summarize(dates, rec, from, today, days) {
  let present = 0, absent = 0, pending = 0;
  const cells = dates.map((d) => {
    if (d < from) return { d, s: "NA" };
    if (!rec[d] && !isClassDay(d, days)) return { d, s: "NA" }; // extra class this student has no record for
    if (d > today) return { d, s: "FUTURE" };
    const s = rec[d] || "PENDING";
    if (s === "PRESENT") present++; else if (s === "ABSENT") absent++; else pending++;
    return { d, s };
  });
  const total = present + absent + pending;
  return { cells, present, absent, pending, total, pct: total ? Math.round((present / total) * 100) : null };
}

export const initials = (n) => n.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase();

export function monthDays(month) {
  const out = [], d = new Date(`${month}-01T00:00:00Z`);
  while (d.toISOString().slice(0, 7) === month) { out.push(d.toISOString().slice(0, 10)); d.setUTCDate(d.getUTCDate() + 1); }
  return out;
}
export const studentFrom = (s) => s.joined || joinDate(s.createdAt);


// ---- display helpers ----
export const fmtTime = (t = "16:00") => {
  const [h, m] = String(t).split(":").map(Number);
  if (Number.isNaN(h)) return "";
  return `${h % 12 || 12}:${String(m || 0).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
};
export const greeting = () => {
  const h = new Date(Date.now() + 6 * H).getUTCHours();
  return h < 5 ? "Working late" : h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : h < 21 ? "Good evening" : "Good night";
};
export const longDate = (s) =>
  new Date(`${s}T00:00:00Z`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
export const dayNum = (s) => Number(s.slice(8));
export const monthShort = (s) =>
  new Date(`${s}T00:00:00Z`).toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" });
