"use client";
import { useEffect, useState } from "react";

export default function MotionNumber({ value, suffix = "" }) {
  const target = Number(value) || 0;
  const [current, setCurrent] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setCurrent(target); return; }
    const start = performance.now();
    const duration = 850;
    let frame;
    const tick = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 4);
      setCurrent(Math.round(target * eased));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target]);
  return <span aria-label={`${target}${suffix}`}>{current.toLocaleString()}{suffix}</span>;
}
