/**
 * Pre-encoded variants of the home hero logo (the page's LCP image).
 *
 * The logo's alpha channel is mostly semi-transparent by design (the arches show
 * through), and the Next.js optimizer encodes WebP alpha almost losslessly:
 * 137-192 KB per variant. Files generated once by `scripts/generate-hero-logo.mjs`
 * (AVIF q60 ~46 KB, WebP with lossy alpha ~57 KB at 640 px) are served
 * as static files, so they cost no Vercel image transformations.
 * Keep this list in sync with the script.
 */
export const HERO_LOGO_WIDTHS = [384, 640, 768] as const;

const srcSet = (ext: "avif" | "webp") =>
  HERO_LOGO_WIDTHS.map((w) => `/images/hero-logo/logo-${w}.${ext} ${w}w`).join(", ");

export const HERO_LOGO = {
  avifSrcSet: srcSet("avif"),
  webpSrcSet: srcSet("webp"),
  fallbackSrc: "/images/hero-logo/logo-640.webp",
  /** Same box as the hero container: h-[35vh] below md, h-[45vh] above. */
  sizes: "(max-width: 768px) 35vh, 45vh",
  intrinsicSize: 768,
} as const;
