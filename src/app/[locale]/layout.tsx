
import { type Metadata } from "next";
import { Suspense } from "react";
import { NextIntlClientProvider } from 'next-intl';
import { getMessages, getTranslations, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { routing } from '@/i18n/routing';
import { clientMessages } from '@/i18n/client-messages';
import { getOgImageUrl, ORG_ID, PLACE_ID } from '@/lib/seo';
import { VENUE_PLACE } from '@/lib/recurring-events-json-ld';
import { SESSIONS, VENUE_POSTAL_ADDRESS } from '@/lib/venue';
import '@/styles/globals.css';
import SmoothScroll from "@/components/SmoothScroll";
import CookieConsentProvider from "@/components/CookieConsentProvider";
import CookieBanner from "@/components/CookieBanner";
import GoogleAnalytics from "@/components/GoogleAnalytics";
import VercelMonitoring from "@/components/VercelMonitoring";
import DocumentProvider from "@/components/documents/DocumentProvider";
import SkipLink from "@/components/SkipLink";
import { serializeJsonLd } from "@/lib/seo";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "metadata" });

  return {
    title: {
      default: t("home_title"),
      template: `%s | Darkstone Catalunya`,
    },
    icons: [{ rel: "icon", url: "/favicon.ico" }],
    metadataBase: new URL("https://www.darkstone.cat"),
    openGraph: {
      siteName: "Darkstone Catalunya",
      type: "website",
      images: [{ url: getOgImageUrl(locale), width: 1200, height: 630, type: "image/png" }],
    },
    twitter: {
      card: "summary_large_image",
      site: "@darkstonecat",
    },
  };
}

export default async function LocaleLayout({
  children,
  params
}: {
  children: React.ReactNode;
  params: Promise<{locale: string}>;
}) {
  const { locale } = await params;

  if (!['ca', 'es', 'en'].includes(locale)) {
    notFound();
  }

  // Static rendering: hands the validated locale to next-intl without reading request headers.
  setRequestLocale(locale);

  const [messages, t] = await Promise.all([
    getMessages(),
    getTranslations({ locale, namespace: "metadata" }),
  ]);

  const orgId = ORG_ID;

  const address = VENUE_POSTAL_ADDRESS;

  const sameAs = [
    "https://instagram.com/darkstone.cat",
    "https://www.facebook.com/profile.php?id=61560270602862",
    "https://x.com/darkstonecat",
    "https://t.me/darkstonecat",
    "https://app.ludoya.com/darkstonecat",
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": orgId,
        additionalType: "https://schema.org/NGO",
        name: "Darkstone Catalunya",
        alternateName: "Associació de jocs de taula i rol a Terrassa — Darkstone Catalunya",
        url: "https://www.darkstone.cat",
        logo: "https://www.darkstone.cat/images/darkstone_logo_768px.webp",
        image: "https://www.darkstone.cat/images/darkstone_logo_768px.webp",
        description: t("home_description"),
        foundingDate: "2024-09-14",
        email: "hola@darkstone.cat",
        address,
        location: { "@id": PLACE_ID },
        areaServed: {
          "@type": "City",
          name: "Terrassa",
          containedInPlace: {
            "@type": "AdministrativeArea",
            name: "Barcelona",
          },
        },
        knowsLanguage: ["ca", "es", "en"],
        sameAs,
        openingHoursSpecification: SESSIONS.map((session) => ({
          "@type": "OpeningHoursSpecification",
          dayOfWeek: session.schemaDay,
          opens: session.opens,
          closes: session.closes,
        })),
      },
      {
        "@type": "WebSite",
        "@id": "https://www.darkstone.cat/#website",
        name: "Darkstone Catalunya",
        url: "https://www.darkstone.cat",
        publisher: { "@id": orgId },
        inLanguage: ["ca", "es", "en"],
        potentialAction: {
          "@type": "SearchAction",
          target: "https://www.darkstone.cat/ludoteca?q={search_term_string}",
          "query-input": "required name=search_term_string",
        },
      },
      VENUE_PLACE,
    ],
  };

  return (
    <html lang={locale} suppressHydrationWarning>
      <head>
        <meta name="theme-color" content="#1C1917" />
        <meta name="version" content={`${process.env.NEXT_PUBLIC_BUILD_DATE} | ${process.env.NEXT_PUBLIC_BUILD_VERSION}`} />
        <link rel="preconnect" href="https://cf.geekdo-images.com" />
        <link rel="dns-prefetch" href="https://www.googletagmanager.com" />
      </head>
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
        />
        <noscript>
          <div style={{ padding: "1rem", backgroundColor: "#B54F00", color: "#fff", textAlign: "center", fontSize: "0.875rem" }}>
            This site requires JavaScript for interactive features like navigation, filters and forms.
          </div>
        </noscript>
        <NextIntlClientProvider messages={clientMessages(messages)}>
          <SmoothScroll>
            <CookieConsentProvider>
              <SkipLink />
              <DocumentProvider>{children}</DocumentProvider>
              <Suspense>
                <CookieBanner />
                <GoogleAnalytics />
                <VercelMonitoring />
              </Suspense>
            </CookieConsentProvider>
          </SmoothScroll>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
