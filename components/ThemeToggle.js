"use client";
import { useEffect, useState } from "react";

export default function ThemeToggle() {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const current = document.documentElement.dataset.theme === "dark";
    document.documentElement.dataset.theme = current ? "dark" : "light";
    setDark(current);
  }, []);
  function toggle() {
    const next = !dark;
    document.documentElement.dataset.theme = next ? "dark" : "light";
    try { localStorage.setItem("hajira-theme", next ? "dark" : "light"); } catch {}
    setDark(next);
  }
  return <button type="button" className="btn theme-toggle" onClick={toggle} aria-label={`Switch to ${dark ? "light" : "dark"} mode`}><span aria-hidden="true">{dark ? "☼" : "◐"}</span>{dark ? "Light mode" : "Dark mode"}</button>;
}
