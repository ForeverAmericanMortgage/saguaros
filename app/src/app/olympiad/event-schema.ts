import { EVENT } from "./event";

const site = "https://scottsdaleolympiad.com";

/** Event details in the format Google reads for event listings. Public facts only. */
export const eventSchema = {
  "@context": "https://schema.org",
  "@type": "Event",
  name: `Scottsdale Olympiad ${EVENT.year}`,
  description: "The Valley’s premier corporate field day. Company teams of six or more compete at Scottsdale Stadium to raise money for Arizona children’s charities.",
  startDate: EVENT.date,
  endDate: EVENT.date,
  eventStatus: "https://schema.org/EventScheduled",
  eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
  url: `${site}/`,
  image: [`${site}/olympiad/og-olympiad-2027.jpg`],
  location: {
    "@type": "Place",
    name: EVENT.venue,
    address: { "@type": "PostalAddress", streetAddress: "7408 E Osborn Rd", addressLocality: "Scottsdale", addressRegion: "AZ", postalCode: "85251", addressCountry: "US" },
  },
  organizer: { "@type": "Organization", name: "The Scottsdale Saguaros", url: "https://saguaros.com" },
} as const;
