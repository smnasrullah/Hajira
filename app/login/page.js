import { login } from "../actions";
import Logo from "@/components/Logo";

export default function Login({ searchParams }) {
  return (
    <div className="login">
      <div className="login-card">
        <div className="brand big"><Logo size={44} /><span className="bt">Hajira<small>Attendance register</small></span></div>
        <h1>Your class register</h1>
        <p className="muted">Sign in to see who showed up, and who didn’t.</p>
        <form action={login} className="stack">
          <input className="inp" type="password" name="password" placeholder="Password" required autoFocus />
          {searchParams?.error && <p className="err">Wrong password. Try again.</p>}
          <button className="btn primary">Sign in</button>
        </form>
      </div>
    </div>
  );
}
