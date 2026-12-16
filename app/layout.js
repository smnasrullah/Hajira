import "./globals.css";
import Link from "next/link";
import { isAuthed } from "@/lib/auth";
import { logout } from "./actions";
import SideNav from "@/components/SideNav";
import Logo from "@/components/Logo";
import ThemeToggle from "@/components/ThemeToggle";

export const metadata = { title: "Hajira — Attendance register", description: "Personal attendance register for teachers" };

export default async function RootLayout({ children }) {
  const authed = isAuthed();
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: "try{const t=localStorage.getItem('hajira-theme');document.documentElement.dataset.theme=t||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light')}catch{document.documentElement.dataset.theme='light'}" }} />
      </head>
      <body>
        {authed ? (
          <div className="shell">
            <aside className="side">
              <Link href="/" className="brand"><Logo /><span className="bt">Hajira<small>Attendance register</small></span></Link>
              <SideNav />
              <div className="side-actions"><ThemeToggle /><form action={logout}><button className="btn ghost out">Log out</button></form></div>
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
