import { useTranslations } from "next-intl";
import type { EventsCalendarMonth } from "@/lib/events/calendar-view";
import { cn } from "@/lib/utils";
import EventsCalendar from "./EventsCalendar";
import { RAIL } from "./EventCard";
import { PROGRAM_GRID } from "./program/grid";

// Placeholders shown while /events waits for Ludoya (see EventsContent). They
// copy the boxes of what replaces them (same classes, same line heights), so
// Ludoya's answer only fills them in: e2e/pages/events-skeleton.spec.ts
// compares both layouts. `animate-pulse` stops under reduced motion.

const BAR = "inline-block animate-pulse rounded-md bg-stone-white-base/70 align-middle";

/**
 * One line of text in the typography of the real one: the line box keeps the
 * font's line height and the bar stands in for the words.
 */
function Line({ className, width, bar = BAR }: { className?: string; width: string; bar?: string }) {
  return (
    <span className={cn("block", className)}>
      <span className={cn(bar, "h-[0.8em]")} style={{ width }} />
    </span>
  );
}

/**
 * The desktop sidebar calendar: the real month grid of the current month (it
 * needs no Ludoya data), without events and inert. Only the event days change
 * when the data arrives.
 */
export function CalendarSkeleton({ month }: { month: EventsCalendarMonth }) {
  return (
    <div aria-hidden="true" inert data-events-skeleton="calendar" className="contents">
      <EventsCalendar className="hidden lg:flex" initial={month} loadedIds={[]} />
    </div>
  );
}

/** Mobile "Properes dates" (EventsDayStrip): title row, week labels, day tiles and dots. */
function StripSkeleton() {
  const t = useTranslations("events.strip");
  return (
    <div data-skeleton-strip className="mb-7 flex flex-col gap-2 lg:hidden">
      <div className="flex items-center justify-between px-1">
        <h2 className="text-[13px] font-bold text-stone-600">{t("title")}</h2>
        <span className="inline-flex min-h-11 items-center gap-1 px-1 text-sm font-bold text-brand-orange-text">
          {t("show_month")}
          <span>▾</span>
        </span>
      </div>
      <div className="relative -mx-4 sm:-mx-6">
        <div className="flex gap-2 overflow-hidden py-0.5 pr-11 pl-4 sm:pl-6">
          {[0, 1, 2, 3].map((week) => (
            <div key={week} className="flex shrink-0 flex-col gap-1">
              <span className="flex h-3.5 items-center">
                <span className={cn(BAR, "h-2.5 w-14")} />
              </span>
              <div className="flex gap-2">
                {[0, 1].map((day) => (
                  <span
                    key={day}
                    data-skeleton-day
                    className="block h-[72px] w-[58px] animate-pulse rounded-[14px] bg-stone-white-base/70"
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="flex justify-center gap-1.5 pt-0.5">
        <span className="h-1.5 w-[18px] rounded-full bg-stone-white-base" />
        <span className="h-1.5 w-1.5 rounded-full bg-stone-white-base" />
      </div>
    </div>
  );
}

/** WeekHeader of EventsTimeline: the current week's title is known, the rest is not. */
function WeekHeaderSkeleton({ current, rail }: { current: boolean; rail: boolean }) {
  const t = useTranslations("events");
  return (
    <div data-skeleton-week className="relative flex flex-wrap items-baseline justify-between gap-2 pb-4 sm:pl-[84px]">
      {rail && <span data-timeline-rail className={cn(RAIL, "top-0 bottom-0")} />}
      <span className="flex flex-col gap-0.5">
        {current ? (
          <h2 className="text-2xl font-extrabold sm:text-3xl">{t("this_week")}</h2>
        ) : (
          <Line className="text-xl font-extrabold" width="11rem" />
        )}
        <Line className="text-sm" width={current ? "15rem" : "9rem"} />
        {/* This week's summary (range, plays, free seats) runs to two lines on phones. */}
        {current && <Line className="text-sm sm:hidden" width="5rem" />}
      </span>
      {!current && <span className="min-h-11 w-28" />}
    </div>
  );
}

/** DateTile of a one-day event: 48 × 56 px (the day number's line height), a 64 px square from sm. */
function TileSkeleton(data: Record<`data-${string}`, string>) {
  return (
    // Opaque, like the real tile: the timeline line runs behind it.
    <span {...data} className="relative block h-14 w-12 shrink-0 rounded-2xl bg-brand-beige sm:size-16">
      <span className="absolute inset-0 animate-pulse rounded-2xl bg-stone-white-base/70" />
    </span>
  );
}

/** A session card (EventCard + SessionCard); `open` adds one row of the program grid. */
function CardSkeleton({ open, rail }: { open: boolean; rail: "first" | "middle" }) {
  return (
    <div className="relative flex gap-3 sm:gap-5">
      <span data-timeline-rail className={cn(RAIL, rail === "first" ? "top-6 bottom-0 sm:top-8" : "top-0 bottom-0")} />
      <div className="w-12 shrink-0 max-sm:hidden sm:w-16">
        <TileSkeleton data-skeleton-tile="" />
      </div>
      <div data-skeleton-card className="mb-5 min-w-0 flex-1 overflow-hidden rounded-[22px] bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3.5 px-5 py-5 sm:px-[22px]">
          <div className="flex min-w-0 items-start gap-3">
            <span className="sm:hidden">
              <TileSkeleton data-skeleton-card-tile="" />
            </span>
            <div className="flex min-w-0 flex-col gap-1">
              <Line className="text-xl font-extrabold sm:text-[22px]" width="12rem" />
              <Line className="text-[15px]" width="13rem" />
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <span className="flex min-w-[120px] flex-col text-sm">
              <Line width="5.5rem" />
              <Line width="6.5rem" />
            </span>
            <span className="min-h-11 w-[150px] animate-pulse rounded-xl border border-stone-300 bg-white" />
          </div>
        </div>
        {open && (
          <div className="border-t border-stone-200 px-5 pt-[18px] pb-[22px] sm:px-[22px]">
            <ul className={PROGRAM_GRID}>
              {[0, 1, 2, 3].map((item) => (
                <li key={item} className="flex flex-col gap-2">
                  <span className="block aspect-[3/4] animate-pulse rounded-[14px] bg-stone-white-base/70" />
                  <span className="block min-h-11 animate-pulse rounded-xl bg-stone-white-base/70" />
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * The mobile day strip and the timeline: this week with two open sessions (the
 * usual Friday and Saturday), then the next week with two closed ones. Carries
 * the one loading announcement.
 */
export function TimelineSkeleton() {
  const t = useTranslations("events");
  return (
    <div role="status" data-events-skeleton="timeline" className="flex flex-col">
      <span className="sr-only">{t("loading")}</span>
      <div aria-hidden="true" className="flex flex-col">
        <StripSkeleton />
        <WeekHeaderSkeleton current rail={false} />
        <CardSkeleton open rail="first" />
        <CardSkeleton open rail="middle" />
        <WeekHeaderSkeleton current={false} rail />
        <CardSkeleton open={false} rail="middle" />
        <CardSkeleton open={false} rail="middle" />
      </div>
    </div>
  );
}
