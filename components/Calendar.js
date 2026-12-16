import Link from "next/link";

const HEAD = ["Sat", "Sun", "Mon", "Tue", "Wed", "Thu", "Fri"];

// data[date] = { tone: "g"|"r"|"y"|"f", text, dots: ["g","y",...], title }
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
        const inner = (
          <>
            <span className="n">{Number(d.slice(8))}</span>
            {x.text && <span className="t">{x.text}</span>}
            {x.dots && <span className="dots">{x.dots.slice(0, 4).map((c, j) => <i key={j} className={c} />)}</span>}
          </>
        );
        return href ? <Link key={d} href={href(d)} className={cls} title={x.title}>{inner}</Link> : <div key={d} className={cls} title={x.title}>{inner}</div>;
      })}
    </div>
  );
}
