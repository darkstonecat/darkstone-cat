import { type Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getAlternates, getOgImageUrl, serializeJsonLd } from "@/lib/seo";
import { buildRecurringSessionEvents } from "@/lib/recurring-events-json-ld";
import NavBar from "@/components/NavBar";
import ScrollProgress from "@/components/ScrollProgress";
import Footer from "@/components/Footer";
import ScrollToTop from "@/components/ScrollToTop";
import Hero from "@/components/home/Hero";
import About from "@/components/home/About";
import Activities from "@/components/home/Activities";
import Schedule from "@/components/home/Schedule";
import JoinUs from "@/components/home/JoinUs";
import Location from "@/components/home/Location";
import Collaborators from "@/components/home/Collaborators";
import SectionDivider from "@/components/home/SectionDivider";

export const revalidate = 3600;

const localeToOg: Record<string, string> = {
  ca: "ca_ES",
  es: "es_ES",
  en: "en_US",
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "metadata" });
  const alternates = getAlternates(locale, "");
  return {
    title: t("home_title"),
    description: t("home_description"),
    alternates,
    openGraph: {
      title: t("home_og_title"),
      description: t("home_og_description"),
      url: alternates.canonical,
      siteName: "Darkstone Catalunya",
      locale: localeToOg[locale] ?? "ca_ES",
      type: "website",
      images: [{ url: getOgImageUrl(locale), width: 1200, height: 630, type: "image/png" }],
    },
    twitter: {
      card: "summary_large_image",
      site: "@darkstonecat",
      creator: "@darkstonecat",
      title: t("home_og_title"),
      description: t("home_og_description"),
    },
  };
}

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  // Static rendering: hands the locale to next-intl without reading request headers.
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "metadata" });
  const sessionEvents = buildRecurringSessionEvents({
    names: { friday: t("event_friday_name"), saturday: t("event_saturday_name") },
    description: t("home_description"),
    now: new Date(),
  });

  return (
    <main id="main-content" className="relative min-h-screen font-sans selection:bg-stone-300">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(sessionEvents) }}
        />
        <ScrollProgress />
        <NavBar />
        <Hero />
        <div className="relative z-10 -mt-[40vh]">
          <SectionDivider topColor="transparent" bottomColor="#1C1917" variant="wave" animated />
          <About />
        </div>
        <div className="relative z-20 -mt-[15vh]">
          <SectionDivider topColor="transparent" bottomColor="#EEE8DC" variant="wave" animated />
          <Activities />
        </div>
        <SectionDivider topColor="#EEE8DC" bottomColor="#1C1917" variant="wave" animated />
        <Schedule />
        <SectionDivider topColor="#1C1917" bottomColor="#EEE8DC" variant="curve" flip />
        <JoinUs />
        <Collaborators />
        <Location />
        <Footer />
        <ScrollToTop />
    </main>
  );
}
