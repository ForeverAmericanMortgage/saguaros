import type { Metadata } from "next";
import OlympiadHub from "./OlympiadHub";
import { eventSchema } from "./event-schema";
import { pageMetadata } from "./pages";

// Public in search. next.config keeps every other host and the private pages out.
export const metadata: Metadata = pageMetadata({
  title: "Scottsdale Olympiad 2027 | The Valley’s premier corporate field day",
  description:
    "Rally six coworkers for a day of games, live music and friendly competition at Scottsdale Stadium on Friday, April 16, 2027. All for Arizona's kids. Register your team today.",
  path: "/",
});

export default function OlympiadPage() {
  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(eventSchema).replace(/</g, "\\u003c") }} />
    <OlympiadHub />
  </>;
}
