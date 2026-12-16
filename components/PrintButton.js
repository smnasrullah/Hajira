"use client";
export default function PrintButton() {
  return <button type="button" className="btn ghost sm noprint" onClick={() => window.print()}>Print report</button>;
}
