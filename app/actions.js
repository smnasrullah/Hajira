"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { makeToken, requireAuth } from "@/lib/auth";
import { windowState, isDate, todayStr } from "@/lib/time";

const T = (v) => String(v ?? "").trim() || null;
const refresh = () => revalidatePath("/", "layout");

function cleanDays(formData) {
  const d = formData.getAll("days").map(Number).filter((n) => n >= 0 && n <= 6);
  return (d.length ? d : [0, 1, 2, 3, 4, 5, 6]).join(",");
}
function cleanStudentDays(formData) {
  return formData.getAll("days").map(Number).filter((n) => n >= 0 && n <= 6).join(",");
}
const cleanTime = (v) => (/^\d{2}:\d{2}$/.test(v) ? v : "16:00");

export async function login(formData) {
  if (formData.get("password") === process.env.ADMIN_PASSWORD) {
    cookies().set("session", makeToken(), {
      httpOnly: true, sameSite: "lax", path: "/",
      secure: process.env.NODE_ENV === "production", maxAge: 30 * 86400,
    });
    redirect("/");
  }
  redirect("/login?error=1");
}

export async function logout() {
  cookies().delete("session");
  redirect("/login");
}

/* ---------- classes ---------- */
export async function createBatch(formData) {
  requireAuth();
  const name = T(formData.get("name"));
  if (!name) return;
  await db.batch.create({ data: { name, subject: T(formData.get("subject")), time: cleanTime(formData.get("time")), days: cleanDays(formData) } });
  refresh();
}

export async function updateBatch(formData) {
  requireAuth();
  const name = T(formData.get("name"));
  if (!name) return;
  await db.batch.update({
    where: { id: String(formData.get("id")) },
    data: { name, subject: T(formData.get("subject")), time: cleanTime(formData.get("time")), days: cleanDays(formData) },
  });
  refresh();
}

export async function deleteBatch(formData) {
  requireAuth();
  await db.batch.delete({ where: { id: String(formData.get("id")) } });
  refresh();
  redirect("/");
}

/* ---------- students ---------- */
const studentData = (f) => ({
  name: T(f.get("name")),
  phone: T(f.get("phone")),
  guardian: T(f.get("guardian")),
  guardianPhone: T(f.get("guardianPhone")),
  school: T(f.get("school")),
  subject: T(f.get("subject")),
  time: cleanTime(String(f.get("time") || "16:00")),
  days: cleanStudentDays(f),
  notes: T(f.get("notes")),
  batchId: T(f.get("batchId")),
  joined: isDate(f.get("joined")) ? f.get("joined") : todayStr(),
});

export async function createStudent(formData) {
  requireAuth();
  const data = studentData(formData);
  if (!data.name) return;
  const s = await db.student.create({ data });
  refresh();
  redirect(`/students/${s.id}`);
}

export async function updateStudent(formData) {
  requireAuth();
  const data = studentData(formData);
  if (!data.name) return;
  await db.student.update({ where: { id: String(formData.get("id")) }, data });
  refresh();
}

// quick add: one student per line, "Name, phone"
export async function addStudent(formData) {
  requireAuth();
  const batchId = String(formData.get("batchId"));
  const joined = todayStr();
  const rows = String(formData.get("names") || "").split("\n").map((s) => s.trim()).filter(Boolean).map((l) => {
    const [name, phone] = l.split(",").map((x) => x.trim());
    return { name, phone: phone || null, batchId, joined };
  });
  if (!rows.length) return;
  await db.student.createMany({ data: rows });
  refresh();
}

export async function deleteStudent(formData) {
  requireAuth();
  await db.student.delete({ where: { id: String(formData.get("id")) } });
  refresh();
  const back = formData.get("back");
  if (back) redirect(String(back));
}

/* ---------- attendance ---------- */
export async function saveAttendance(batchId, date, records) {
  requireAuth();
  if (!isDate(date)) return { error: "Invalid date." };
  const batch = await db.batch.findUnique({ where: { id: batchId } });
  if (!batch) return { error: "Class not found." };

  // Server-side rule check (cannot be bypassed from the browser). Any day is allowed,
  // as long as it has started and is within 24 hours of the class start time.
  const state = windowState(date, batch.time);
  if (state === "future") return { error: "Future attendance cannot be marked yet." };
  if (state === "locked") return { error: "The 24-hour window is over. This attendance is locked." };

  const valid = new Set((await db.student.findMany({ where: { id: { in: Object.keys(records) } }, select: { id: true } })).map((s) => s.id));
  const ok = ["PRESENT", "ABSENT", "PENDING"];
  const rows = Object.entries(records).filter(([id, st]) => valid.has(id) && ok.includes(st));

  await db.$transaction(
    rows.map(([studentId, status]) =>
      db.attendance.upsert({
        where: { studentId_date: { studentId, date } },
        update: { status, batchId },
        create: { studentId, batchId, date, status },
      })
    )
  );
  refresh();
  return { ok: true };
}

// Student-first attendance. Each student owns a schedule and may study a different subject.
export async function saveStudentAttendance(date, records) {
  requireAuth();
  if (!isDate(date)) return { error: "Invalid date." };
  const ids = Object.keys(records || {});
  if (!ids.length) return { ok: true };
  const students = await db.student.findMany({ where: { id: { in: ids } }, include: { batch: true } });
  const byId = new Map(students.map((s) => [s.id, s]));
  const ok = new Set(["PRESENT", "ABSENT", "PENDING"]);
  const rows = Object.entries(records).filter(([id, status]) => {
    const s = byId.get(id);
    if (!s || !ok.has(status)) return false;
    const state = windowState(date, s.time || s.batch?.time || "16:00");
    return state === "open";
  });
  const invalidWindow = rows.length !== Object.entries(records).length;
  if (invalidWindow) return { error: "Some attendance could not be saved because the student’s marking window is closed." };
  await db.$transaction(rows.map(([studentId, status]) => db.attendance.upsert({
    where: { studentId_date: { studentId, date } },
    update: { status, batchId: null },
    create: { studentId, date, status, batchId: null },
  })));
  // No revalidatePath here on purpose: the attendance board keeps its own state while autosaving,
  // and re-rendering the page after every save would reset it. Other pages re-fetch on navigation
  // (see staleTimes in next.config.js), so they always show the new marks.
  return { ok: true };
}

export async function saveStudentDay(studentId, date, status) {
  requireAuth();
  if (!isDate(date) || !["PRESENT", "ABSENT", "PENDING"].includes(status)) return { error: "Invalid attendance update." };
  const student = await db.student.findUnique({ where: { id: studentId }, include: { batch: true } });
  if (!student) return { error: "Student not found." };
  if (windowState(date, student.time || student.batch?.time || "16:00") !== "open") return { error: "The attendance window is closed." };
  await db.attendance.upsert({
    where: { studentId_date: { studentId, date } },
    update: { status, batchId: null },
    create: { studentId, date, status, batchId: null },
  });
  refresh();
  return { ok: true };
}
