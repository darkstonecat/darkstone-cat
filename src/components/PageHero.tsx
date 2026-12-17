import type { ReactNode, Ref } from "react";

interface PageHeroProps {
  title: ReactNode;
  /** Small uppercase line above the title. */
  eyebrow?: ReactNode;
  /** One line or short paragraph under the title. */
  subtitle?: ReactNode;
  /** Rendered under the subtitle, inside the header (chips, counts, steps, banners). */
  children?: ReactNode;
  /** Makes the h1 focusable (`tabIndex=-1`) so a screen swap can move focus to it. */
  headingRef?: Ref<HTMLHeadingElement>;
}

/**
 * The dark, centred header of every subpage reached from the home. A server
 * component with a CSS entrance (`animate-page-hero`), so the header is in the
 * server HTML and needs no JavaScript; reduced motion is handled in globals.css.
 */
export default function PageHero({ title, eyebrow, subtitle, children, headingRef }: PageHeroProps) {
  return (
    <section className="bg-stone-custom pt-28 pb-10 text-center text-brand-white sm:pt-32 sm:pb-12">
      <div className="container mx-auto px-6">
        {eyebrow && (
          <p className="animate-page-hero mb-4 text-sm font-medium tracking-widest text-brand-white/50 uppercase">{eyebrow}</p>
        )}
        <h1
          ref={headingRef}
          tabIndex={headingRef ? -1 : undefined}
          // Below 360 px a long one-word title ("Esdeveniments") did not fit at text-4xl with a
          // wide system font and widened the page; break-words keeps any other word inside.
          className="animate-page-hero text-3xl font-bold tracking-tight break-words text-balance outline-none min-[360px]:text-4xl sm:text-5xl md:text-6xl lg:text-pretty"
        >
          {title}
        </h1>
        {subtitle && (
          <p className="animate-page-hero mx-auto mt-5 max-w-2xl text-lg text-pretty text-brand-white/60 [animation-delay:100ms]">
            {subtitle}
          </p>
        )}
        {children}
      </div>
    </section>
  );
}
