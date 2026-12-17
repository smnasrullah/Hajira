import Link from "next/link";

const HEAD = ["Sat", "Sun", "Mon", "Tue", "Wed", "Thu", "Fri"];

// data[date] = { tone: g|y|r|f, text?, counts?: {present, absent, pending}, title }
export default function Calendar({ month, data = {}, href, selected, today }) {
  const first = new Date(`${month}-01T00:00:00Z`);
  const lead = (first.getUTCDay() + 1) % 7; // weeks start on Saturday
  const n = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  const cells = Array(lead).fill(null);
  for (let d = 1; d <= n; d++) cells.push(`${month}-${String(d).padStart(2, "0")}`);
  return (
    <div className="cal" role="grid" aria-label="Month calendar">
      {HEAD.map((h) => <div key={h} className="cal-h" role="columnheader">{h}</div>)}
      {cells.map((d, i) => {
        if (!d) return <div key={`x${i}`} className="cal-x" />;
        const x = data[d] || {};
        const cls = `cal-d ${x.tone || ""} ${d === today ? "today" : ""} ${d === selected ? "sel" : ""}`;
        const label = `${Number(d.slice(8))}: ${x.title || "no lessons"}`;
        const inner = (
          <>
            <span>{Number(d.slice(8))}</span>
            {x.text && <span className="tick">{x.text}</span>}
            {x.counts && (
              <span className="tally" aria-hidden="true">
                {x.counts.present > 0 && <i className="p">{x.counts.present}</i>}
                {x.counts.absent > 0 && <i className="a">{x.counts.absent}</i>}
                {x.counts.pending > 0 && <i className="u">{x.counts.pending}</i>}
              </span>
            )}
          </>
        );
        return href
          ? <Link key={d} href={href(d)} className={cls} title={label} aria-label={label} aria-current={d === selected ? "date" : undefined} scroll={false}>{inner}</Link>
          : <div key={d} className={cls} title={label} aria-label={label} role="gridcell">{inner}</div>;
      })}
    </div>
  );
}
