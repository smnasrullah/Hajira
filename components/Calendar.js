import Link from "next/link";

const HEAD = ["Sat", "Sun", "Mon", "Tue", "Wed", "Thu", "Fri"];

// data[date] may include per-student present/absent/pending counts and a readable title.
export default function Calendar({ month, data = {}, href, selected, today }) {
  const first = new Date(`${month}-01T00:00:00Z`);
  const lead = (first.getUTCDay() + 1) % 7; // week starts on Saturday
  const n = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  const cells = Array(lead).fill(null);
  for (let d = 1; d <= n; d++) cells.push(`${month}-${String(d).padStart(2, "0")}`);
  return (
    <div className="cal">
      {HEAD.map((h) => <div key={h} className="calh">{h}</div>)}
      {cells.map((d, i) => {
        if (!d) return <div key={i} className="calx" />;
        const x = data[d] || {};
        const cls = `calc ${x.tone || ""} ${d === today ? "today" : ""} ${d === selected ? "sel" : ""}`;
        const label = x.title || `${d}, select to view attendance`;
        const inner = (
          <>
            <span className="n">{Number(d.slice(8))}</span>
            {x.text && <span className="t">{x.text}</span>}
            {x.counts && <span className="calendar-counts" aria-hidden="true"><i className="cc-present">P{x.counts.present}</i><i className="cc-absent">A{x.counts.absent}</i><i className="cc-pending">·{x.counts.pending}</i></span>}
            {x.dots && <span className="dots">{x.dots.slice(0, 4).map((c, j) => <i key={j} className={c} />)}</span>}
          </>
        );
        return href ? <Link key={d} href={href(d)} className={cls} title={label} aria-label={label}>{inner}</Link> : <div key={d} className={cls} title={label}>{inner}</div>;
      })}
    </div>
  );
}
