import type { Metadata } from "next";

export const SITE = "https://scottsdaleolympiad.com";
const shareImage = "/olympiad/og-olympiad-2027.jpg";

/** Hub views that have their own address, so each can be shared and found in search. */
export const viewPaths = { "tax-credit": "/tax-credit", guide: "/team-guide", fundraising: "/sponsorships" } as const;
export type PageView = keyof typeof viewPaths;

/** Where a view lives: its own page if it has one, otherwise a section of the home page. */
export function viewHref(view: string): string {
  return Object.hasOwn(viewPaths, view) ? viewPaths[view as PageView] : view === "home" ? "/" : `/#${view}`;
}

export function pageMetadata({ title, description, path, index = true }: { title: string; description: string; path: string; index?: boolean }): Metadata {
  return {
    metadataBase: new URL(SITE),
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website", url: path, siteName: "Scottsdale Olympiad", title, description, locale: "en_US",
      images: [{ url: shareImage, width: 1200, height: 630, alt: "A 2026 Olympiad team at Scottsdale Stadium" }],
    },
    twitter: { card: "summary_large_image", title, description, images: [shareImage] },
    robots: { index, follow: true },
  };
}
