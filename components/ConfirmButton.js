"use client";
export default function ConfirmButton({ message, className, children }) {
  return <button className={className} onClick={(e) => { if (!confirm(message)) e.preventDefault(); }}>{children}</button>;
}
