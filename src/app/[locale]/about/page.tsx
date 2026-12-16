import { Suspense } from "react";
import { type Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getAlternates, getOgImageUrl, getBreadcrumbJsonLd, getWebPageJsonLd, serializeJsonLd } from "@/lib/seo";
import NavBar from "@/components/NavBar";
import Footer from "@/components/Footer";
import ScrollToTop from "@/components/ScrollToTop";
import AboutHero from "@/components/about/AboutHero";
import AboutOrigin from "@/components/about/AboutOrigin";
import AboutStats from "@/components/about/AboutStats";
import AboutStatsLoader from "@/components/about/AboutStatsLoader";
import AboutMissionValues from "@/components/about/AboutMissionValues";
import AboutValues from "@/components/about/AboutValues";
import AboutBoard from "@/components/about/AboutBoard";
import AboutTimeline from "@/components/about/AboutTimeline";
import AboutCollaborators from "@/components/about/AboutCollaborators";
import AboutWhyJoin from "@/components/about/AboutWhyJoin";
import AboutCTA from "@/components/about/AboutCTA";
import SectionDivider from "@/components/home/SectionDivider";

export const revalidate = 86400;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "metadata" });
  const alternates = getAlternates(locale, "/about");
  return {
    title: t("about_title"),
    description: t("about_description"),
    alternates,
    openGraph: {
      title: t("about_title"),
      description: t("about_description"),
      url: alternates.canonical,
      images: [{ url: getOgImageUrl(locale), width: 1200, height: 630, alt: t("about_title") }],
    },
    twitter: {
      card: "summary_large_image",
      site: "@darkstonecat",
      creator: "@darkstonecat",
      title: t("about_title"),
      description: t("about_description"),
    },
  };
}

export default async function AboutPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  // Static rendering: hands the locale to next-intl without reading request headers.
  setRequestLocale(locale);
  // The game and member counts are not awaited here: AboutStatsLoader streams them in.
  const [tNav, t] = await Promise.all([
    getTranslations({ locale, namespace: "nav" }),
    getTranslations({ locale, namespace: "metadata" }),
  ]);
  const breadcrumbJsonLd = getBreadcrumbJsonLd(locale, [
    { name: tNav("about"), path: "/about" },
  ]);
  const webPageJsonLd = getWebPageJsonLd(locale, "/about", t("about_title"), t("about_description"));

  return (
    <main id="main-content" className="relative min-h-screen font-sans selection:bg-stone-300">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd([breadcrumbJsonLd, webPageJsonLd]) }}
      />
      <NavBar />
      <AboutHero />
      <SectionDivider topColor="#1C1917" bottomColor="#EEE8DC" variant="curve" flip />
      <AboutOrigin />
      <Suspense fallback={<AboutStats gameCount={0} memberCount={null} />}>
        <AboutStatsLoader />
      </Suspense>
      <AboutMissionValues />
      <AboutValues />
      <AboutBoard />
      <AboutTimeline />
      <AboutCollaborators />
      <AboutWhyJoin />
      <AboutCTA />
      <Footer />
      <ScrollToTop />
    </main>
  );
}
