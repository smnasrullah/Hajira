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
