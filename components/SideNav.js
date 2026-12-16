"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Grid, Book, Users } from "./Icons";

export default function SideNav({ batches }) {
  const path = usePathname();
  const item = (href, label, on, Icon) => (
    <Link key={href} href={href} className={`nav ${on ? "on" : ""}`} aria-current={on ? "page" : undefined}><Icon /><span>{label}</span></Link>
  );
  return (
    <nav className="navlist" aria-label="Main">
      {item("/", "Dashboard", path === "/", Grid)}
      {item("/students", "All students", path.startsWith("/students"), Users)}
      <p className="navh">Your classes</p>
      {batches.map((b) => item(`/batches/${b.id}`, b.name, path === `/batches/${b.id}`, Book))}
      {!batches.length && <p className="navempty">No classes yet</p>}
    </nav>
  );
}
