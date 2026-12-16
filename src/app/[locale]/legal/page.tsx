import { type Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getAlternates, getOgImageUrl, getBreadcrumbJsonLd, getWebPageJsonLd, serializeJsonLd } from "@/lib/seo";
import NavBar from "@/components/NavBar";
import Footer from "@/components/Footer";
import ScrollToTop from "@/components/ScrollToTop";
import LegalContent from "@/components/legal/LegalContent";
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
  const alternates = getAlternates(locale, "/legal");
  return {
    title: t("legal_title"),
    description: t("legal_description"),
    alternates,
    robots: { index: false, follow: true },
    openGraph: {
      title: t("legal_title"),
      description: t("legal_description"),
      url: alternates.canonical,
      images: [{ url: getOgImageUrl(locale), width: 1200, height: 630, type: "image/png" }],
    },
    twitter: {
      card: "summary_large_image",
      title: t("legal_title"),
      description: t("legal_description"),
    },
  };
}

export default async function LegalPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  // Static rendering: hands the locale to next-intl without reading request headers.
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "metadata" });
  const breadcrumbJsonLd = getBreadcrumbJsonLd(locale, [
    { name: locale === "ca" ? "Avís legal" : locale === "es" ? "Aviso legal" : "Legal notice", path: "/legal" },
  ]);
  const webPageJsonLd = getWebPageJsonLd(locale, "/legal", t("legal_title"), t("legal_description"));

  return (
    <main id="main-content" className="relative min-h-screen font-sans selection:bg-stone-300">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd([breadcrumbJsonLd, webPageJsonLd]) }}
      />
      <NavBar />
      <ScopedMessages route="/legal">
        <LegalContent />
      </ScopedMessages>
      <Footer />
      <ScrollToTop />
    </main>
  );
}
