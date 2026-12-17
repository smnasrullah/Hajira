import Link from "next/link";

export default function NotFound() {
  return (
    <div className="center-page"><div className="stack">
      <span className="big-num">404</span>
      <h1>We can’t find that page</h1>
      <p className="muted">The link may be old, or the student may have been deleted.</p>
      <Link href="/" className="btn btn-primary">Go to Home</Link>
    </div></div>
  );
}
