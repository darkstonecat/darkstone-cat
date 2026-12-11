import { describe, expect, it } from "vitest";
import { buildRecurringSessionEvents } from "@/lib/recurring-events-json-ld";
import { ORG_ID } from "@/lib/seo";
import { getSession } from "@/lib/venue";

const NAMES = { friday: "Friday session", saturday: "Saturday session" };
const NOW = new Date("2026-12-11T10:00:00Z");

function build() {
  return buildRecurringSessionEvents({ names: NAMES, description: "desc", now: NOW });
}

function weekday(isoDate: string) {
  return new Date(`${isoDate}T12:00:00Z`).getUTCDay();
}

describe("buildRecurringSessionEvents", () => {
  it("starts each weekly event on its own weekday", () => {
    const [friday, saturday] = build();
    expect(friday.eventSchedule.byDay).toBe("https://schema.org/Friday");
    expect(weekday(friday.startDate)).toBe(5);
    expect(saturday.eventSchedule.byDay).toBe("https://schema.org/Saturday");
    expect(weekday(saturday.startDate)).toBe(6);
  });

  it("starts no earlier than the founding date, at the first matching day", () => {
    const [friday, saturday] = build();
    expect(saturday.startDate).toBe("2024-09-14");
    expect(friday.startDate).toBe("2024-09-20");
    expect(friday.offers.validFrom).toBe(friday.startDate);
  });

  it("ends one year after now and keeps the session hours", () => {
    const [friday] = build();
    expect(friday.endDate).toBe("2027-12-11");
    expect(friday.eventSchedule.startTime).toBe(getSession("friday").opens);
    expect(friday.eventSchedule.endTime).toBe(getSession("friday").closes);
  });

  it("is self-contained: the place is inline and the organizer points at the layout node", () => {
    const [friday] = build();
    expect(friday.location["@type"]).toBe("Place");
    expect(friday.location.address.streetAddress).toBeTruthy();
    expect(friday.organizer["@id"]).toBe(ORG_ID);
    expect(friday.name).toBe("Darkstone Catalunya — Friday session");
  });
});
