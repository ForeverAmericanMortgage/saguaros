"use client";
import { useEffect } from "react";
import { track } from "@vercel/analytics";
import { Analytics } from "@vercel/analytics/next";
import { countedUrl, opensRegistration } from "./visit-url";

/** Counts visits to the public pages, and how many visits open team registration. */
export default function Visits() {
  useEffect(() => {
    let counted = false;
    let retry: ReturnType<typeof setTimeout>;
    const check = () => {
      clearTimeout(retry);
      if (counted || !opensRegistration(window.location.hash) || !countedUrl(window.location.href)) return;
      // Wait for the counter, so its address filter is in place before anything is recorded.
      if (!window.va) { retry = setTimeout(check, 250); return; }
      counted = true;
      track("Registration opened");
    };
    check(); window.addEventListener("hashchange", check);
    return () => { clearTimeout(retry); window.removeEventListener("hashchange", check); };
  }, []);
  return <Analytics beforeSend={event => { const url = countedUrl(event.url); return url ? { ...event, url } : null; }} />;
}
