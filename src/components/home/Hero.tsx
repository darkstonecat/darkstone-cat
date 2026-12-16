"use client";

import { useTranslations } from "next-intl";
import * as m from "motion/react-client";
import { useRef } from "react";
import { useScroll, useTransform } from "motion/react";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { useAuthUser } from "@/hooks/useAuthUser";
import { Link } from "@/i18n/routing";
import { HERO_LOGO } from "@/lib/hero-logo";



export default function Hero() {
  const t = useTranslations("hero");
  const containerRef = useRef<HTMLDivElement>(null);
  // Reduced motion freezes the scroll zoom and shift; the fades stay.
  const reduce = usePrefersReducedMotion();
  // The server renders the visitor button; a signed-in member gets the events
  // link once the session cookie is read, before the button's entrance starts.
  const { user, loading } = useAuthUser();
  const isMember = !loading && user !== null;

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"]
  });

  const scaleLogo = useTransform(scrollYProgress, [0, 1], [1, reduce ? 1 : 1.4]);
  const scaleTitle = useTransform(scrollYProgress, [0, 1], [1, reduce ? 1 : 0.8]);
  const opacityText = useTransform(scrollYProgress, [0, 0.5], [1, 0]);
  const yText = useTransform(scrollYProgress, [0, 0.5], [0, reduce ? 0 : -20]);
  const opacityHero = useTransform(scrollYProgress, [0.6, 1], [1, 0]);


  return (
    <div ref={containerRef} className="relative h-[150vh] bg-brand-beige text-stone-custom">
      <m.section
        style={{ opacity: opacityHero }}
        id="hero"
        className="sticky top-0 flex h-screen flex-col items-center justify-center overflow-hidden px-4 text-center z-0"
      >
        <m.div
          style= {{ scale: scaleLogo }}
          className="relative aspect-square h-[35vh] md:h-[45vh] max-w-5xl"
        >
          <div className="w-full h-full relative animate-hero-logo-spring">
            {/* Static pre-encoded variants instead of next/image: see src/lib/hero-logo.ts. */}
            <picture>
              <source type="image/avif" srcSet={HERO_LOGO.avifSrcSet} sizes={HERO_LOGO.sizes} />
              <img
                src={HERO_LOGO.fallbackSrc}
                srcSet={HERO_LOGO.webpSrcSet}
                sizes={HERO_LOGO.sizes}
                width={HERO_LOGO.intrinsicSize}
                height={HERO_LOGO.intrinsicSize}
                alt="Darkstone Catalunya Logo"
                fetchPriority="high"
                decoding="async"
                className="absolute inset-0 h-full w-full object-contain drop-shadow-2xl"
              />
            </picture>
          </div>
        </m.div>

        <m.h1
          style={{ scale: scaleTitle }}
          className="w-full font-extrabold tracking-tight text-[clamp(2rem,6vw,8rem)] leading-none animate-hero-text-spring [animation-delay:0.2s] [--spring-y:30px] [--spring-r:0deg]"
        >
          Darkstone Catalunya
          <span className="mt-6 block text-[clamp(1rem,2.5vw,2rem)] font-light tracking-normal opacity-65">
            {t("tagline")}
          </span>
        </m.h1>

        <m.div
          style={{ opacity: opacityText, y: yText }}
          className="flex flex-col items-center"
        >

          <p
            className="mt-4 max-w-lg opacity-65 origin-bottom animate-hero-text-spring [animation-delay:0.55s] [--spring-y:50px] [--spring-r:-3deg]"
          >
            {t("description")}
          </p>

          <div
            className="mt-10 origin-bottom animate-hero-text-spring [animation-delay:0.7s] [--spring-y:50px] [--spring-r:6deg]"
          >
            <Link
              href={isMember ? "/events" : "/register"}
              className="animate-cta-nudge group relative inline-flex items-center justify-center overflow-hidden rounded-full bg-brand-orange px-8 py-4 text-lg font-semibold text-white transition-transform duration-200 hover:scale-105 active:scale-[0.97]"
            >
              <span className="mr-2">{t(isMember ? "cta_member" : "cta")}</span>
              <span className="transition-transform duration-300 group-hover:translate-x-1">→</span>
            </Link>
          </div>
        </m.div>
      </m.section>
    </div>
  );
}
