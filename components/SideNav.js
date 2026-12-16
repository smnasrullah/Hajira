"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Grid, Users } from "./Icons";

export default function SideNav() {
  const path = usePathname();
  const item = (href, label, on, Icon) => (
    <Link key={href} href={href} className={`nav ${on ? "on" : ""}`} aria-current={on ? "page" : undefined}><Icon /><span>{label}</span></Link>
  );
  return (
    <nav className="navlist" aria-label="Main">
      {item("/", "Dashboard", path === "/", Grid)}
      {item("/students", "Students", path.startsWith("/students"), Users)}
    </nav>
  );
}
