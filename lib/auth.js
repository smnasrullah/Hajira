import crypto from "crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

const sign = (v) => crypto.createHmac("sha256", process.env.AUTH_SECRET || "dev").update(v).digest("hex");

export function makeToken() {
  const v = String(Date.now());
  return `${v}.${sign(v)}`;
}

export function isAuthed() {
  const t = cookies().get("session")?.value;
  if (!t) return false;
  const [v, s] = t.split(".");
  if (!v || !s) return false;
  const e = sign(v);
  if (s.length !== e.length) return false;
  return crypto.timingSafeEqual(Buffer.from(s), Buffer.from(e)) && Date.now() - Number(v) < 30 * 864e5;
}

export function requireAuth() {
  if (!isAuthed()) redirect("/login");
}
