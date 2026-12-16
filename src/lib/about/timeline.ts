/**
 * Layout and scroll focus of the /about timeline (`AboutTimeline`). Pure: no DOM, no React.
 *
 * Layout: a vertical line on a constant scale (`TIMELINE_PX_PER_DAY`), with a marker per year
 * and a tick per month. Each card goes to the side whose previous card ends higher, so close
 * dates land on opposite sides; cards may still overlap (their background is translucent).
 *
 * Focus: a band of ±`zone` px around the viewport centre. Every card whose date (its dot on the
 * line) is inside the band is in focus, one per side (the nearest); with none inside, the
 * nearest card overall. The rest fade with their distance from the band, and a card lying under
 * another one of its side that is nearer the centre is "covered" and fades further.
 */

export const TIMELINE_PX_PER_DAY = 2;
/** Half the height of the focus band, in px (about four weeks at 2 px per day). */
export const TIMELINE_FOCUS_ZONE = 56;

const DAY_MS = 86_400_000;
/** Space above the first year marker and below the last card. */
const PAD = 48;
/** The card starts this far above its dot, so the dot sits next to the date. */
export const TIMELINE_CARD_ANCHOR = 24;
/** Estimated card heights, used only to pick a side. */
const CARD_HEIGHT = { major: 200, secondary: 160 } as const;
const CARD_GAP = 16;

export type TimelineSide = "left" | "right";

export type TimelineLayout = {
  /** One per event, in the same order: `y` is the dot's position from the top of the track. */
  items: { y: number; side: TimelineSide }[];
  years: { year: number; y: number }[];
  months: { y: number }[];
  height: number;
};

const utc = (date: string) => Date.parse(`${date}T00:00:00Z`);

export function layoutTimeline(events: readonly { date: string; type: "major" | "secondary" }[]): TimelineLayout {
  if (events.length === 0) return { items: [], years: [], months: [], height: 0 };
  const first = new Date(utc(events[0].date));
  const start = Date.UTC(first.getUTCFullYear(), first.getUTCMonth(), 1);
  const yAt = (ms: number) => PAD + Math.round((ms - start) / DAY_MS) * TIMELINE_PX_PER_DAY;

  const bottom: Record<TimelineSide, number> = { left: 0, right: 0 };
  let previous: TimelineSide = "left";
  let end = 0;
  const items = events.map((event) => {
    const y = yAt(utc(event.date));
    const top = y - TIMELINE_CARD_ANCHOR;
    const side: TimelineSide =
      bottom.left === bottom.right ? (previous === "left" ? "right" : "left") : bottom.left < bottom.right ? "left" : "right";
    previous = side;
    bottom[side] = top + CARD_HEIGHT[event.type] + CARD_GAP;
    end = Math.max(end, top + CARD_HEIGHT[event.type]);
    return { y, side };
  });

  const firstYear = first.getUTCFullYear();
  const lastYear = new Date(utc(events[events.length - 1].date)).getUTCFullYear();
  const years: TimelineLayout["years"] = [{ year: firstYear, y: PAD }];
  const months: TimelineLayout["months"] = [];
  for (let year = firstYear; year <= lastYear; year++) {
    for (let month = 0; month < 12; month++) {
      const ms = Date.UTC(year, month, 1);
      if (ms <= start) continue;
      if (year === lastYear && ms > utc(events[events.length - 1].date)) break;
      if (month === 0) years.push({ year, y: yAt(ms) });
      else months.push({ y: yAt(ms) });
    }
  }

  return { items, years, months, height: end + PAD };
}

/** A card measured in viewport coordinates: its dot's centre and its own top and bottom. */
export type FocusInput = { anchor: number; top: number; bottom: number; side: TimelineSide };
/** `distance`: 0 inside the band, growing to 1 `range` px beyond its edge. */
export type FocusState = { focus: boolean; covered: boolean; distance: number };

export function computeFocus(
  cards: readonly FocusInput[],
  center: number,
  { zone = TIMELINE_FOCUS_ZONE, range }: { zone?: number; range: number }
): FocusState[] {
  const offset = cards.map((c) => Math.abs(c.anchor - center));
  const focused = new Set<number>();
  for (const side of ["left", "right"] as const) {
    let best = -1;
    cards.forEach((c, i) => {
      if (c.side === side && offset[i] <= zone && (best < 0 || offset[i] < offset[best])) best = i;
    });
    if (best >= 0) focused.add(best);
  }
  if (focused.size === 0 && cards.length > 0) {
    focused.add(offset.reduce((best, value, i) => (value < offset[best] ? i : best), 0));
  }

  return cards.map((c, i) => {
    const focus = focused.has(i);
    const covered =
      !focus &&
      cards.some(
        (o, j) =>
          j !== i && o.side === c.side && (focused.has(j) || offset[j] < offset[i]) && o.top < c.bottom && c.top < o.bottom
      );
    const distance = Math.min(Math.max(0, offset[i] - zone) / Math.max(range, 1), 1);
    return { focus, covered, distance };
  });
}

export type FocusVisual = { focus: boolean; opacity: number; scale: number; blur: number; zIndex: number };

const round = (value: number, places: number) => Math.round(value * 10 ** places) / 10 ** places;

/** Scale of a card out of focus: at the edge of the focus band, and the floor far from it. */
export const TIMELINE_SCALE_NEAR = 0.92;
export const TIMELINE_SCALE_FAR = 0.72;
/** Blur of a card lying under a nearer one; cards that are only far away stay sharp. */
const COVERED_BLUR = 1.5;

/**
 * How a card looks for its focus state. Out of focus, it shrinks from `TIMELINE_SCALE_NEAR` to
 * `TIMELINE_SCALE_FAR` on an ease-out curve (most of the shrink happens just outside the band)
 * and fades. Reduced motion keeps only the fade.
 */
export function focusVisual({ focus, covered, distance }: FocusState, reducedMotion: boolean): FocusVisual {
  if (focus) return { focus: true, opacity: 1, scale: 1, blur: 0, zIndex: 30 };
  let opacity = Math.max(0.12, 0.72 - 0.9 * distance);
  if (covered) opacity = Math.min(opacity, 0.22);
  const eased = 1 - (1 - distance) ** 2;
  const scale = reducedMotion ? 1 : TIMELINE_SCALE_NEAR - (TIMELINE_SCALE_NEAR - TIMELINE_SCALE_FAR) * eased;
  const blur = reducedMotion || !covered ? 0 : COVERED_BLUR;
  return {
    focus: false,
    opacity: round(opacity, 2),
    scale: round(scale, 3),
    blur: round(blur, 1),
    zIndex: Math.max(1, 20 - Math.round(distance * 10) - (covered ? 10 : 0)),
  };
}

type Size = { width: number; height: number };

/** The largest box a poster may fill, per entry type: phones, then from `sm`. */
export const POSTER_MAX_BOX = {
  major: { base: { width: 96, height: 120 }, sm: { width: 140, height: 168 } },
  secondary: { base: { width: 72, height: 90 }, sm: { width: 92, height: 104 } },
} as const;

/**
 * The size a poster is shown at: its own shape, fitted in `max`, never enlarged. Set on the
 * element before the image loads, so the card keeps its height (an `auto` image measures 0).
 */
export function posterBox(image: Size, max: Size): Size {
  const ratio = Math.min(max.width / image.width, max.height / image.height, 1);
  return { width: Math.round(image.width * ratio), height: Math.round(image.height * ratio) };
}
