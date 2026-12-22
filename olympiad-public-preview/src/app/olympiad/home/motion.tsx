'use client';
import { useEffect, useRef, type CSSProperties } from 'react';
import styles from './home.module.css';

/** Marks an element with data-seen the first time it scrolls into view; the CSS does the rest. */
export function useSeen<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    const element = ref.current!;
    const watch = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { element.dataset.seen = ''; watch.disconnect(); } }, { threshold: .25 });
    watch.observe(element);
    return () => watch.disconnect();
  }, []);
  return ref;
}

/** A number that counts up inside a data-seen block. Screen readers get the plain figure. */
export function Count({ to, before = '', after = '' }: { to: number; before?: string; after?: string }) {
  return <><span className={styles.spoken}>{before}{to}{after}</span><span className={styles.count} aria-hidden="true" style={{ '--n': to } as CSSProperties}><i>{before}</i><i className={styles.digits}/><i>{after}</i></span></>;
}
