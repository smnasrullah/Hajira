"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, ClipCheck, Users, Chart, Help } from "./Icons";

const ITEMS = [
  ["/", "Home", Home, (p) => p === "/"],
  ["/attendance", "Attendance", ClipCheck, (p) => p.startsWith("/attendance")],
  ["/students", "Students", Users, (p) => p.startsWith("/students")],
  ["/reports", "Reports", Chart, (p) => p.startsWith("/reports")],
  ["/help", "Help", Help, (p) => p.startsWith("/help")],
];

export function SideNav() {
  const path = usePathname();
  return (
    <nav className="navlist" aria-label="Main">
      {ITEMS.map(([href, label, Icon, on]) => (
        <Link key={href} href={href} className="nav" aria-current={on(path) ? "page" : undefined}><Icon /><span>{label}</span></Link>
      ))}
    </nav>
  );
}

export function TabBar() {
  const path = usePathname();
  return (
    <nav className="tabbar" aria-label="Main">
      {ITEMS.map(([href, label, Icon, on]) => (
        <Link key={href} href={href} className="tab" aria-current={on(path) ? "page" : undefined}><span className="ic"><Icon /></span><span>{label}</span></Link>
      ))}
    </nav>
  );
}
