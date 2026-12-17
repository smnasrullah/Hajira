"use client";

export default function Error({ reset }) {
  return (
    <div className="center-page"><div className="stack">
      <h1>Something went wrong</h1>
      <p className="muted">This is usually a short connection problem with the database. Your saved attendance is safe.</p>
      <button className="btn btn-primary" onClick={reset}>Try again</button>
    </div></div>
  );
}
