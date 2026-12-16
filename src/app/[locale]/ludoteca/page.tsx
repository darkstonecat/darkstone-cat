import { connection } from "next/server";
import { type Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { getAlternates, getOgImageUrl, getBreadcrumbJsonLd, getWebPageJsonLd, serializeJsonLd } from "@/lib/seo";
import { Suspense } from "react";
import NavBar from "@/components/NavBar";
import Footer from "@/components/Footer";
import ScrollToTop from "@/components/ScrollToTop";
import LudotecaHero from "@/components/ludoteca/LudotecaHero";
import LudotecaClient from "@/components/ludoteca/LudotecaClient";
import { LudotecaCount, LudotecaJsonLd } from "@/components/ludoteca/LudotecaContent";
import { CountSkeleton } from "@/components/ludoteca/LudotecaSkeletons";
import { fetchBggCollection } from "@/lib/bgg";

export const revalidate = 86400;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "metadata" });
  const alternates = getAlternates(locale, "/ludoteca");
  return {
    title: t("ludoteca_title"),
    description: t("ludoteca_description"),
    alternates,
    openGraph: {
      title: t("ludoteca_title"),
      description: t("ludoteca_description"),
      url: alternates.canonical,
      images: [{ url: getOgImageUrl(locale), width: 1200, height: 630, alt: t("ludoteca_title") }],
    },
    twitter: {
      card: "summary_large_image",
      site: "@darkstonecat",
      creator: "@darkstonecat",
      title: t("ludoteca_title"),
      description: t("ludoteca_description"),
    },
  };
}

export default async function LudotecaPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  // Dynamic for now: LudotecaClient reads useSearchParams, and a static page would render the game grid only after hydration (the BGG fetch keeps its own cache).
  await connection();
  // Started here and never awaited by the page: the header, the filters and the
  // toolbar render at once, and only the count, the grid, the data-driven filters
  // and the JSON-LD wait, each inside its own <Suspense> (a cold BGG cache can
  // poll on 202 for over 30 s). LudotecaClient reads the promise with use().
  const collection = fetchBggCollection();
  const [tNav, t] = await Promise.all([
    getTranslations({ locale, namespace: "nav" }),
    getTranslations({ locale, namespace: "metadata" }),
  ]);
  const breadcrumbJsonLd = getBreadcrumbJsonLd(locale, [
    { name: tNav("ludoteca"), path: "/ludoteca" },
  ]);
  const webPageJsonLd = getWebPageJsonLd(locale, "/ludoteca", t("ludoteca_title"), t("ludoteca_description"));

  return (
    <main id="main-content" className="relative flex min-h-screen flex-col font-sans selection:bg-stone-300">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd([breadcrumbJsonLd, webPageJsonLd]) }}
      />
      <NavBar />
      <LudotecaHero
        count={
          <Suspense fallback={<CountSkeleton />}>
            <LudotecaCount data={collection} locale={locale} />
          </Suspense>
        }
      />

      <section className="flex-1 bg-brand-beige pb-8 md:pb-20">
        <LudotecaClient collection={collection} />
      </section>
      <Suspense fallback={null}>
        <LudotecaJsonLd data={collection} listName={t("ludoteca_title")} />
      </Suspense>

      <Footer />
      <ScrollToTop />
    </main>
  );
}
