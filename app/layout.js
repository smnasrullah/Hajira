import "./globals.css";
import Link from "next/link";
import { Bricolage_Grotesque, Hanken_Grotesk } from "next/font/google";
import { isAuthed } from "@/lib/auth";
import { db } from "@/lib/db";
import { logout } from "./actions";
import SideNav from "@/components/SideNav";
import Logo from "@/components/Logo";

const display = Bricolage_Grotesque({ subsets: ["latin"], variable: "--f-display" });
const body = Hanken_Grotesk({ subsets: ["latin"], variable: "--f-body" });

export const metadata = { title: "Hajira — Attendance register", description: "Personal attendance register for teachers" };

export default async function RootLayout({ children }) {
  const authed = isAuthed();
  const batches = authed ? await db.batch.findMany({ orderBy: { createdAt: "asc" }, select: { id: true, name: true } }) : [];
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>
        {authed ? (
          <div className="shell">
            <aside className="side">
              <Link href="/" className="brand"><Logo /><span className="bt">Hajira<small>Attendance register</small></span></Link>
              <SideNav batches={batches} />
              <form action={logout}><button className="btn ghost out">Log out</button></form>
            </aside>
            <main className="wrap">{children}</main>
          </div>
        ) : (
          <main className="wrap">{children}</main>
        )}
      </body>
    </html>
  );
}
