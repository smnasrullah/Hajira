import { login } from "../actions";
import Brand from "@/components/Brand";
import ThemeToggle from "@/components/ThemeToggle";
import PasswordField from "@/components/PasswordField";
import SubmitButton from "@/components/SubmitButton";
import { Check, XIcon } from "@/components/Icons";

export const metadata = { title: "Sign in" };

export default function Login({ searchParams }) {
  return (
    <div className="auth">
      <section className="auth-side" aria-hidden="true">
        <div>
          <p className="big-bn" lang="bn">হাজিরা</p>
          <p>Mark who came to class in a few taps, and see every student’s month at a glance.</p>
        </div>
        <div className="auth-roll">
          <div><span className="mini p"><Check size={15} /></span>Rahim Uddin, present</div>
          <div><span className="mini a"><XIcon size={15} /></span>Nusrat Jahan, absent</div>
          <div><span className="mini p"><Check size={15} /></span>Tanvir Hasan, present</div>
        </div>
      </section>
      <main className="auth-main" id="main">
        <div className="auth-theme"><ThemeToggle variant="icon" /></div>
        <div className="auth-card">
          <Brand className="brand-sm" />
          <h2>Welcome back</h2>
          <p className="muted">Enter your password to open the register.</p>
          <form action={login} className="stack" style={{ marginTop: 22 }}>
            <PasswordField />
            {searchParams?.error && <p className="banner bad" role="alert"><span>That password isn’t right. Check it and try again.</span></p>}
            <SubmitButton pending="Signing in…" className="btn btn-primary btn-block">Sign in</SubmitButton>
          </form>
        </div>
      </main>
    </div>
  );
}
