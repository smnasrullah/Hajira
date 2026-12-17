"use client";
import { useFormStatus } from "react-dom";

export default function ConfirmButton({ message, className, children, pending = "Working…" }) {
  const { pending: busy } = useFormStatus();
  return <button className={className} disabled={busy} onClick={(e) => { if (!confirm(message)) e.preventDefault(); }}>{busy ? pending : children}</button>;
}
