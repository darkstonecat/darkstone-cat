import { ORG_ID, PLACE_ID } from "@/lib/seo";
import { SESSIONS, VENUE_POSTAL_ADDRESS, type SessionDay } from "@/lib/venue";

const BASE_URL = "https://www.darkstone.cat";
const LOGO_URL = `${BASE_URL}/images/darkstone_logo_768px.webp`;
const EVENTS_URL = `${BASE_URL}/events`;

/** First day the association met (a Saturday). */
export const FOUNDING_DATE = "2024-09-14";

const SCHEMA_WEEKDAY = { Friday: 5, Saturday: 6 } as const;

/** schema.org Place node shared by the layout graph and the home events. */
export const VENUE_PLACE = {
  "@type": "Place",
  "@id": PLACE_ID,
  name: "Darkstone Catalunya",
  address: VENUE_POSTAL_ADDRESS,
  geo: {
    "@type": "GeoCoordinates",
    latitude: 41.5637,
    longitude: 2.0089,
  },
} as const;

/** First date on or after `fromIso` (YYYY-MM-DD) that falls on `weekday` (0 = Sunday). */
function firstWeekdayOnOrAfter(fromIso: string, weekday: number) {
  const date = new Date(`${fromIso}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + ((weekday - date.getUTCDay() + 7) % 7));
  return date.toISOString().slice(0, 10);
}

function oneYearAfter(now: Date) {
  const date = new Date(now);
  date.setUTCFullYear(date.getUTCFullYear() + 1);
  return date.toISOString().slice(0, 10);
}

/**
 * The weekly open sessions as schema.org Events. Emitted only on the home
 * page: Google expects event markup on the page about the event, and /events
 * already marks up each dated session from Ludoya.
 */
export function buildRecurringSessionEvents({
  names,
  description,
  now,
}: {
  names: Record<SessionDay, string>;
  description: string;
  now: Date;
}) {
  const endDate = oneYearAfter(now);

  return SESSIONS.map((session) => {
    const startDate = firstWeekdayOnOrAfter(FOUNDING_DATE, SCHEMA_WEEKDAY[session.schemaDay]);
    return {
      "@context": "https://schema.org",
      "@type": "Event",
      name: `Darkstone Catalunya — ${names[session.day]}`,
      description,
      startDate,
      endDate,
      eventSchedule: {
        "@type": "Schedule",
        repeatFrequency: "P1W",
        byDay: `https://schema.org/${session.schemaDay}`,
        startTime: session.opens,
        endTime: session.closes,
      },
      location: VENUE_PLACE,
      organizer: { "@type": "Organization", "@id": ORG_ID, name: "Darkstone Catalunya", url: BASE_URL },
      performer: { "@type": "Organization", "@id": ORG_ID, name: "Darkstone Catalunya" },
      eventStatus: "https://schema.org/EventScheduled",
      eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
      image: LOGO_URL,
      url: EVENTS_URL,
      isAccessibleForFree: true,
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "EUR",
        availability: "https://schema.org/InStock",
        validFrom: startDate,
        url: EVENTS_URL,
      },
    };
  });
}
