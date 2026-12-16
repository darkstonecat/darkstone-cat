import { type Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getAlternates, getOgImageUrl, getBreadcrumbJsonLd, getWebPageJsonLd, serializeJsonLd } from "@/lib/seo";
import NavBar from "@/components/NavBar";
import Footer from "@/components/Footer";
import ScrollToTop from "@/components/ScrollToTop";
import CookiesContent from "@/components/legal/CookiesContent";
import ScopedMessages from "@/i18n/ScopedMessages";

// Prerendered: regenerate daily so build-time values (the footer year) never outlive a day.
export const revalidate = 86400;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "metadata" });
  const alternates = getAlternates(locale, "/cookies");
  return {
    title: t("cookies_title"),
    description: t("cookies_description"),
    alternates,
    robots: { index: false, follow: true },
    openGraph: {
      title: t("cookies_title"),
      description: t("cookies_description"),
      url: alternates.canonical,
      images: [{ url: getOgImageUrl(locale), width: 1200, height: 630, type: "image/png" }],
    },
    twitter: {
      card: "summary_large_image",
      title: t("cookies_title"),
      description: t("cookies_description"),
    },
  };
}

export default async function CookiesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  // Static rendering: hands the locale to next-intl without reading request headers.
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "metadata" });
  const breadcrumbJsonLd = getBreadcrumbJsonLd(locale, [
    { name: "Cookies", path: "/cookies" },
  ]);
  const webPageJsonLd = getWebPageJsonLd(locale, "/cookies", t("cookies_title"), t("cookies_description"));

  return (
    <main id="main-content" className="relative min-h-screen font-sans selection:bg-stone-300">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd([breadcrumbJsonLd, webPageJsonLd]) }}
      />
      <NavBar />
      <ScopedMessages route="/cookies">
        <CookiesContent />
      </ScopedMessages>
      <Footer />
      <ScrollToTop />
    </main>
  );
}
