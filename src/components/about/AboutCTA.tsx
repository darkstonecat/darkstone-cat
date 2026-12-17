"use client";

import { useTranslations } from "next-intl";
import { motion } from "motion/react";
import { Link } from "@/i18n/routing";
import { useAuthUser } from "@/hooks/useAuthUser";
import TextReveal from "@/components/TextReveal";
import DocumentLink from "@/components/documents/DocumentLink";

const docLinkClass =
  "inline-flex min-h-11 items-center font-semibold text-brand-orange-text underline underline-offset-4 transition-colors hover:text-brand-orange";

export default function AboutCTA() {
  const t = useTranslations("about_page");
  const tDocs = useTranslations("documents");
  const tConduct = useTranslations("conduct");
  const tDataProtection = useTranslations("data_protection");
  const tNav = useTranslations("nav");
  // Static page: the server renders the sign-up button; a signed-in member gets
  // the link to their area once the session cookie is read.
  const { user, loading } = useAuthUser();
  const isMember = !loading && user !== null;

  return (
    <section className="bg-brand-beige py-24 text-stone-custom">
      <div className="container mx-auto px-6">
        <div className="mx-auto flex max-w-3xl flex-col items-center text-center">
          <TextReveal
            text={t("cta_title")}
            as="h2"
            className="text-4xl font-black tracking-tight md:text-6xl"
          />

          <motion.p
            className="mt-6 text-lg text-stone-custom/65 md:text-xl"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 0.65, y: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.6, delay: 0.1 }}
          >
            {t("cta_subtitle")}
          </motion.p>

          <motion.div
            className="mt-10 flex flex-col items-center gap-4 sm:flex-row"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            <Link
              href={isMember ? "/profile" : "/register"}
              className="group inline-flex items-center gap-2 rounded-full bg-brand-orange px-8 py-4 text-lg font-semibold text-white transition-transform duration-200 hover:scale-105 active:scale-[0.97]"
            >
              {isMember ? tNav("my_area_cta") : t("cta_primary_button")}
              <span className="inline-block transition-transform duration-200 group-hover:translate-x-1">
                &rarr;
              </span>
            </Link>

            <Link
              href="/contact"
              className="inline-flex items-center gap-2 rounded-full border-2 border-stone-custom/20 px-8 py-4 text-lg font-semibold text-stone-custom transition-colors duration-200 hover:border-stone-custom/40 hover:bg-stone-custom/5"
            >
              {t("cta_secondary_button")}
            </Link>
          </motion.div>

          <section aria-labelledby="about-documents" className="mt-12 text-sm text-stone-custom/70">
            <p id="about-documents">{tDocs("about_intro")}</p>
            <p className="mt-2 flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
              <DocumentLink doc="conduct" className={docLinkClass}>
                {tConduct("title")}
              </DocumentLink>
              <span aria-hidden="true" className="text-stone-custom/40">
                &middot;
              </span>
              <DocumentLink doc="data-protection" className={docLinkClass}>
                {tDataProtection("title")}
              </DocumentLink>
            </p>
          </section>
        </div>
      </div>
    </section>
  );
}
