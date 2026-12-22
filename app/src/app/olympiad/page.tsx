import type { Metadata } from "next";
import OlympiadHub from "./OlympiadHub";
import { eventSchema } from "./event-schema";

const title = "Scottsdale Olympiad 2027 | The Valley’s premier corporate field day";
const description =
  "Rally six coworkers for a day of games, live music and friendly competition at Scottsdale Stadium on Friday, April 16, 2027. All for Arizona's kids. Register your team today.";
const shareImage = "/olympiad/og-olympiad-2027.jpg";

export const metadata: Metadata = {
  metadataBase: new URL("https://scottsdaleolympiad.com"),
  title,
  description,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: "/",
    siteName: "Scottsdale Olympiad",
    title,
    description,
    locale: "en_US",
    images: [{ url: shareImage, width: 1200, height: 630, alt: "A 2026 Olympiad team at Scottsdale Stadium" }],
  },
  twitter: { card: "summary_large_image", title, description, images: [shareImage] },
  // Public in search. next.config keeps every other host and the private pages out.
  robots: { index: true, follow: true },
};

export default function OlympiadPage() {
  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(eventSchema).replace(/</g, "\\u003c") }} />
    <OlympiadHub />
  </>;
}
