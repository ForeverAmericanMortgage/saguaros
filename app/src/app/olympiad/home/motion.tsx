'use client';
import { useEffect, useRef, useState, type RefObject } from 'react';

export const calmMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Calls back once, the first time the element comes into view. */
export function useFirstView(ref: RefObject<Element | null>, onView: () => void) {
  const callback = useRef(onView);
  useEffect(() => {
    if (!ref.current) return;
    const seen = new IntersectionObserver(entries => { if (entries.some(entry => entry.isIntersecting)) { seen.disconnect(); callback.current(); } }, { threshold: .4 });
    seen.observe(ref.current);
    return () => seen.disconnect();
  }, [ref]);
}

/** Shows the real number in the page source, then counts up to it when first seen. */
export function CountUp({ to, prefix = '' }: { to: number; prefix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [value, setValue] = useState<number | null>(null);
  useFirstView(ref, () => {
    if (calmMotion()) return;
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / 1500);
      setValue(t === 1 ? null : Math.round(to * (1 - (1 - t) ** 4)));
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
  const show = (n: number) => prefix + n.toLocaleString('en-US');
  return <span ref={ref}><span aria-hidden="true">{show(value ?? to)}</span><span className="sr-only" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clipPath: 'inset(50%)' }}>{show(to)}</span></span>;
}
