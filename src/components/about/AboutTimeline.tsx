"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { motion } from "motion/react";
import { ArrowOutwardIcon } from "@/components/events/icons";
import { useLenis } from "@/components/SmoothScroll";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { TIMELINE_EVENTS, type TimelineEvent } from "@/data/timeline-events";
import {
  TIMELINE_FOCUS_ZONE,
  POSTER_MAX_BOX,
  computeFocus,
  focusVisual,
  layoutTimeline,
  posterBox,
  type FocusInput,
  type FocusVisual,
  type TimelineSide,
} from "@/lib/about/timeline";
import { cn } from "@/lib/utils";

const layout = layoutTimeline(TIMELINE_EVENTS);
/** The first event of each year: on phones its year heads it in the flow. */
const firstOfYear = new Map(
  layout.years.map((year) => [TIMELINE_EVENTS.findIndex((e) => e.date.startsWith(String(year.year))), year.year])
);

function sameVisuals(a: FocusVisual[] | null, b: FocusVisual[]): boolean {
  return (
    a !== null &&
    a.length === b.length &&
    a.every(
      (v, i) =>
        v.focus === b[i].focus &&
        v.opacity === b[i].opacity &&
        v.scale === b[i].scale &&
        v.blur === b[i].blur &&
        v.zIndex === b[i].zIndex
    )
  );
}

/**
 * Which cards are in focus for the current scroll position (`computeFocus`), measured from the
 * DOM on scroll and resize, once per frame. Null until the first measure, so the server HTML
 * and the first client render show every card whole.
 */
function useTimelineFocus(
  sectionRef: React.RefObject<HTMLElement | null>,
  cardRefs: React.RefObject<(HTMLElement | null)[]>,
  dotRefs: React.RefObject<(HTMLElement | null)[]>,
  reducedMotion: boolean
): FocusVisual[] | null {
  const [visuals, setVisuals] = useState<FocusVisual[] | null>(null);

  useEffect(() => {
    let frame = 0;
    const measure = () => {
      frame = 0;
      const viewport = window.innerHeight;
      const inputs: FocusInput[] = [];
      for (let i = 0; i < TIMELINE_EVENTS.length; i++) {
        const card = cardRefs.current[i];
        const dot = dotRefs.current[i];
        if (!card || !dot) return;
        const c = card.getBoundingClientRect();
        const d = dot.getBoundingClientRect();
        const side: TimelineSide = c.left + c.width / 2 < d.left + d.width / 2 ? "left" : "right";
        inputs.push({ anchor: d.top + d.height / 2, top: c.top, bottom: c.bottom, side });
      }
      const states = computeFocus(inputs, viewport / 2, {
        zone: TIMELINE_FOCUS_ZONE,
        range: Math.max(viewport / 2 - TIMELINE_FOCUS_ZONE, 1),
      });
      const next = states.map((state) => focusVisual(state, reducedMotion));
      setVisuals((previous) => (sameVisuals(previous, next) ? previous : next));
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    // Listen and measure only while the section is near the viewport: no layout reads on load
    // (they forced a reflow during hydration) nor on scrolls far away from the timeline.
    let listening = false;
    const start = () => {
      if (listening) return;
      listening = true;
      window.addEventListener("scroll", schedule, { passive: true });
      window.addEventListener("resize", schedule);
      schedule();
    };
    const stop = () => {
      if (!listening) return;
      listening = false;
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
    };
    const section = sectionRef.current;
    let observer: IntersectionObserver | undefined;
    if (typeof IntersectionObserver === "undefined" || !section) start();
    else {
      observer = new IntersectionObserver(([entry]) => (entry.isIntersecting ? start() : stop()), { rootMargin: "50% 0px" });
      observer.observe(section);
    }
    return () => {
      observer?.disconnect();
      stop();
    };
  }, [sectionRef, cardRefs, dotRefs, reducedMotion]);

  return visuals;
}

/** True when the focus came from the keyboard (a mouse click also focuses the link or button it hits). */
function isKeyboardFocus(target: EventTarget): boolean {
  try {
    return target instanceof Element && target.matches(":focus-visible");
  } catch {
    return true;
  }
}

/**
 * The event poster at its own shape, no frame: fitted in a maximum box (`posterBox`). Its exact
 * size is reserved through CSS variables on the wrapper, so nothing moves when it loads.
 */
function Poster({ event, alt }: { event: TimelineEvent; alt: string }) {
  const isMajor = event.type === "major";
  const max = POSTER_MAX_BOX[event.type];
  const base = posterBox(event.imageSize, max.base);
  const sm = posterBox(event.imageSize, max.sm);
  return (
    <div
      className="shrink-0"
      style={
        {
          "--pw-sm": `${base.width}px`,
          "--ph-sm": `${base.height}px`,
          "--pw": `${sm.width}px`,
          "--ph": `${sm.height}px`,
        } as CSSProperties
      }
    >
      <Image
        src={event.image}
        alt={alt}
        width={event.imageSize.width}
        height={event.imageSize.height}
        sizes={isMajor ? "(min-width: 640px) 140px, 96px" : "(min-width: 640px) 92px, 72px"}
        quality={60}
        className="block h-[var(--ph-sm)] w-[var(--pw-sm)] rounded-md shadow-[0_10px_24px_-8px_rgba(0,0,0,0.6)] sm:h-[var(--ph)] sm:w-[var(--pw)]"
      />
    </div>
  );
}

/** A small outside link (new tab); the hidden text names the event, so each link reads on its own. */
function OutsideLink({ href, label, eventName, newTab }: { href: string; label: string; eventName: string; newTab: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex min-h-8 items-center gap-1 rounded-full border border-stone-white-hover/20 px-3 text-xs font-semibold text-stone-white-hover/80 transition-colors hover:border-brand-orange-light hover:text-brand-orange-light"
    >
      {label}
      <ArrowOutwardIcon />
      <span className="sr-only">
        {" "}
        · {eventName} {newTab}
      </span>
    </a>
  );
}

export default function AboutTimeline() {
  const t = useTranslations("about_page");
  const lenis = useLenis();
  const reducedMotion = usePrefersReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);
  const cardRefs = useRef<(HTMLElement | null)[]>([]);
  const dotRefs = useRef<(HTMLElement | null)[]>([]);
  const visuals = useTimelineFocus(sectionRef, cardRefs, dotRefs, reducedMotion);

  /** Scrolls the page so the event's dot sits at the centre of the viewport, where it takes the focus. */
  const centerOn = useCallback(
    (index: number) => {
      const dot = dotRefs.current[index];
      if (!dot) return;
      const box = dot.getBoundingClientRect();
      const target = window.scrollY + box.top + box.height / 2 - window.innerHeight / 2;
      if (lenis) lenis.scrollTo(target);
      else window.scrollTo({ top: target, behavior: reducedMotion ? "auto" : "smooth" });
    },
    [lenis, reducedMotion]
  );

  return (
    <section ref={sectionRef} className="overflow-x-clip bg-stone-custom py-20 text-stone-white-hover">
      <div className="mx-auto max-w-6xl px-6">
        {/* Header */}
        <div className="mb-16 text-center">
          <motion.span
            className="mb-3 block text-xs uppercase tracking-[0.2em] text-stone-white-hover/50"
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.4 }}
          >
            {t("timeline_title")}
          </motion.span>
          <motion.h2
            className="text-3xl font-black tracking-tight sm:text-4xl"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.5, delay: 0.05 }}
          >
            {t("timeline_subtitle")}
          </motion.h2>
        </div>

        {/*
          Track. Phones: line on the left, cards stacked in the flow, each year heading its first card.
          From lg: line in the centre on a constant scale (2 px per day), cards on both sides at their date.
        */}
        <div className="relative lg:h-[var(--track-h)]" style={{ "--track-h": `${layout.height}px` } as CSSProperties}>
          <div aria-hidden="true" className="absolute top-0 bottom-0 left-4 w-px bg-stone-white-hover/15 lg:left-1/2 lg:w-0.5 lg:-translate-x-1/2" />

          {/* Year bands and month ticks (lg) */}
          {layout.years.map((year) => (
            <div
              key={year.year}
              aria-hidden="true"
              className="absolute inset-x-0 hidden border-t border-dashed border-stone-white-hover/10 lg:block"
              style={{ top: year.y }}
            >
              {/* Decorative: drawn as generated content, not text, so it is not read nor checked for contrast */}
              <span
                data-year={year.year}
                className="absolute top-2 left-0 text-7xl leading-none font-black tracking-tighter text-stone-white-hover/[0.07] before:content-[attr(data-year)]"
              />
              <span className="absolute top-0 left-1/2 z-[2] -translate-x-1/2 -translate-y-1/2 rounded-full bg-stone-white-hover px-2.5 py-1 text-[13px] font-black text-stone-custom">
                {year.year}
              </span>
            </div>
          ))}
          {layout.months.map((month) => (
            <span
              key={month.y}
              aria-hidden="true"
              className="absolute left-1/2 hidden h-px w-2.5 -translate-x-1/2 bg-stone-white-hover/25 lg:block"
              style={{ top: month.y }}
            />
          ))}

          {TIMELINE_EVENTS.map((event, i) => {
            const { y, side } = layout.items[i];
            const isMajor = event.type === "major";
            const isLeft = side === "left";
            const name = t(event.nameKey);
            const visual = visuals?.[i];
            const year = firstOfYear.get(i);
            const cardStyle: CSSProperties | undefined = visual && {
              opacity: visual.opacity,
              transform: visual.scale === 1 ? undefined : `scale(${visual.scale})`,
              filter: visual.blur ? `blur(${visual.blur}px)` : undefined,
              zIndex: visual.zIndex,
            };

            return (
              <div
                key={event.id}
                className="relative pb-6 pl-12 lg:absolute lg:inset-x-0 lg:top-[var(--y)] lg:h-0 lg:p-0"
                style={{ "--y": `${y}px` } as CSSProperties}
              >
                {year !== undefined && (
                  <p aria-hidden="true" className="relative mb-4 -ml-12 flex items-center lg:hidden">
                    <span className="ml-4 -translate-x-1/2 rounded-full bg-stone-white-hover px-2.5 py-1 text-[13px] font-black text-stone-custom">
                      {year}
                    </span>
                  </p>
                )}

                <div className="relative lg:static">
                  {/* Dot on the line: centres its card when clicked (the title button does the same for keyboards) */}
                  <button
                    type="button"
                    tabIndex={-1}
                    aria-hidden="true"
                    onClick={() => centerOn(i)}
                    className="absolute top-6 -left-8 z-[3] grid size-7 -translate-x-1/2 -translate-y-1/2 cursor-pointer place-items-center lg:top-0 lg:left-1/2"
                    ref={(el) => {
                      dotRefs.current[i] = el;
                    }}
                  >
                    <span
                      className={cn(
                        "block rounded-full shadow-[0_0_0_4px_var(--color-stone-custom)] transition-all duration-200",
                        visual?.focus
                          ? isMajor
                            ? "size-[18px] bg-brand-orange-light ring-[9px] ring-brand-orange-light/30"
                            : "size-[18px] bg-stone-white-hover/80 ring-[9px] ring-stone-white-hover/20"
                          : isMajor
                            ? "size-3.5 bg-brand-orange"
                            : "size-2 bg-stone-white-hover/55"
                      )}
                    />
                  </button>

                  {/* Connector from the line to the card (lg) */}
                  <span
                    aria-hidden="true"
                    className={cn(
                      "absolute top-0 hidden h-px w-[30px] lg:block",
                      isLeft ? "right-[calc(50%+6px)]" : "left-[calc(50%+6px)]",
                      visual?.focus ? (isMajor ? "bg-brand-orange-light" : "bg-stone-white-hover/80") : "bg-stone-white-hover/25"
                    )}
                    style={{ opacity: visual ? Math.max(visual.opacity, 0.3) : undefined }}
                  />

                  <article
                    ref={(el) => {
                      cardRefs.current[i] = el;
                    }}
                    // Mouse: a click anywhere but on a link centres the card. Keyboard: the title button
                    // does, and so does moving the keyboard focus into the card.
                    onClick={(e) => {
                      if (!(e.target as Element).closest("a")) centerOn(i);
                    }}
                    onFocus={(e) => {
                      if (isKeyboardFocus(e.target)) centerOn(i);
                    }}
                    className={cn(
                      "relative cursor-pointer rounded-2xl p-3 ring-1 backdrop-blur-sm sm:p-4",
                      "shadow-[0_24px_48px_-24px_rgba(0,0,0,0.7)]",
                      !reducedMotion && "transition-[opacity,transform,filter] duration-200 ease-out",
                      // In focus: orange for a major entry, the grey of the link buttons for a secondary one.
                      visual?.focus
                        ? isMajor
                          ? "bg-[#292524] ring-brand-orange-light/55"
                          : "bg-[#292524] ring-stone-white-hover/20"
                        : "bg-[#292524]/70 ring-stone-white-hover/10",
                      "origin-[0_24px] lg:absolute lg:-top-6",
                      isMajor ? "lg:w-[min(470px,calc(50%-36px))]" : "lg:w-[min(420px,calc(50%-36px))]",
                      isLeft ? "lg:right-[calc(50%+36px)] lg:origin-[100%_24px]" : "lg:left-[calc(50%+36px)]"
                    )}
                    style={cardStyle}
                  >
                    <div className={cn("flex items-start gap-4 sm:gap-5", !isLeft && "lg:flex-row-reverse")}>
                      <Poster event={event} alt={t("timeline_poster_alt", { name })} />
                      <div className={cn("flex min-w-0 flex-1 flex-col gap-1.5", isLeft && "lg:text-right")}>
                        <span className="block text-xs font-semibold uppercase tracking-[0.14em] text-brand-orange-light">
                          {t(event.dateKey)}
                        </span>
                        <h3 className={cn("leading-tight font-extrabold", isMajor ? "text-lg sm:text-xl" : "text-base")}>
                          <button
                            type="button"
                            className={cn("cursor-pointer text-left transition-colors hover:text-brand-orange-light", isLeft && "lg:text-right")}
                          >
                            {name}
                          </button>
                        </h3>
                        <p className={cn("leading-relaxed text-stone-white-hover/70", isMajor ? "text-sm" : "text-[13px]")}>
                          {t(event.descriptionKey)}
                        </p>
                        <div className={cn("mt-1 flex flex-wrap gap-1.5", isLeft && "lg:justify-end")}>
                          <OutsideLink href={event.links.instagram} label="Instagram" eventName={name} newTab={t("timeline_new_tab")} />
                          {event.links.web && (
                            <OutsideLink href={event.links.web} label={t("timeline_web")} eventName={name} newTab={t("timeline_new_tab")} />
                          )}
                          {event.links.press && (
                            <OutsideLink href={event.links.press} label={t("timeline_press")} eventName={name} newTab={t("timeline_new_tab")} />
                          )}
                        </div>
                      </div>
                    </div>
                  </article>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
