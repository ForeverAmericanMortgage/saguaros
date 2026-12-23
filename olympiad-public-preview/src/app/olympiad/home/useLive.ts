'use client';
import { useEffect, useState } from 'react';

/** Loads a public board and keeps it current: every minute, and whenever the tab comes back into view. */
export function useLive<T>(action: 'directory' | 'leaderboard'): { data: T | null; updated: string } {
  const [state, setState] = useState<{ data: T | null; updated: string }>({ data: null, updated: '' });
  useEffect(() => {
    let mounted = true, pending = false;
    async function refresh() {
      if (pending || document.hidden) return;
      pending = true;
      try {
        const response = await fetch(`/olympiad/api/pilot?action=${action}`, { cache: 'no-store' });
        if (!response.ok) return;
        const data = await response.json() as T;
        if (mounted) setState({ data, updated: new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) });
      } catch { /* Keep the last good board; the next refresh retries. */ }
      finally { pending = false; }
    }
    const onVisible = () => void refresh();
    void refresh();
    const timer = window.setInterval(onVisible, 60000);
    document.addEventListener('visibilitychange', onVisible);
    return () => { mounted = false; window.clearInterval(timer); document.removeEventListener('visibilitychange', onVisible); };
  }, [action]);
  return state;
}
