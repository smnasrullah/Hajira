"use client";
import { Sun, Moon } from "./Icons";

function apply(theme) {
  document.documentElement.dataset.theme = theme;
  try { localStorage.setItem("hajira-theme", theme); } catch {}
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "dark" ? "#070b18" : "#0e1938");
}

// Both icons are always in the DOM; CSS shows the right one from <html data-theme>, so there is no flash.
export default function ThemeToggle({ variant = "side" }) {
  const toggle = () => apply(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
  const icon = <><Moon className="t-moon" /><Sun className="t-sun" /></>;
  if (variant === "icon") {
    return <button type="button" className="btn btn-quiet btn-icon theme-btn" onClick={toggle} aria-label="Switch between light and dark mode" title="Light or dark mode">{icon}</button>;
  }
  return (
    <button type="button" className="side-btn theme-btn" onClick={toggle} aria-label="Switch between light and dark mode">
      {icon}<span className="t-label-dark">Dark mode</span><span className="t-label-light">Light mode</span>
    </button>
  );
}
