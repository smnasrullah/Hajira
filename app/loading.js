export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading">
      <div className="page-progress" />
      <div className="skel" style={{ height: 40, width: "42%", marginBottom: 12 }} />
      <div className="skel" style={{ height: 18, width: "62%", marginBottom: 28 }} />
      <div className="stats">{[0, 1, 2, 3].map((i) => <div key={i} className="skel" style={{ height: 88 }} />)}</div>
      <div className="skel" style={{ height: 320 }} />
    </div>
  );
}
