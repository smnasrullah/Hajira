"use client";
import { useState } from "react";
import { Eye, EyeOff } from "./Icons";

export default function PasswordField() {
  const [show, setShow] = useState(false);
  return (
    <label className="field">
      <span>Password</span>
      <span className="pw">
        <input className="input" type={show ? "text" : "password"} name="password" required autoFocus autoComplete="current-password" placeholder="Your password" />
        <button type="button" className="btn btn-quiet btn-icon btn-sm" onClick={() => setShow((s) => !s)} aria-label={show ? "Hide password" : "Show password"} aria-pressed={show}>{show ? <EyeOff /> : <Eye />}</button>
      </span>
    </label>
  );
}
