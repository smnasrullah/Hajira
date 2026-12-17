"use client";
import { useFormStatus } from "react-dom";

export default function SubmitButton({ children, pending = "Saving…", className = "btn btn-primary" }) {
  const { pending: busy } = useFormStatus();
  return <button type="submit" className={className} disabled={busy} aria-busy={busy}>{busy ? pending : children}</button>;
}
