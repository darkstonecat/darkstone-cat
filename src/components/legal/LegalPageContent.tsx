"use client";

import { useTranslations } from "next-intl";
import { motion } from "motion/react";
import type { ReactNode } from "react";
import DocumentLink from "@/components/documents/DocumentLink";
import PageHero from "@/components/PageHero";

const linkClass = "font-semibold underline transition-opacity hover:opacity-80";

/** Rich-text tags any legal paragraph can use to open an association document in its dialog. */
const DOCUMENT_TAGS = {
  conductLink: (chunks: ReactNode) => (
    <DocumentLink doc="conduct" className={linkClass}>
      {chunks}
    </DocumentLink>
  ),
  dataProtectionLink: (chunks: ReactNode) => (
    <DocumentLink doc="data-protection" className={linkClass}>
      {chunks}
    </DocumentLink>
  ),
};

interface LegalSection {
  titleKey: string;
  paragraphs: readonly string[];
}

interface LegalPageContentProps {
  namespace: string;
  titleKey: string;
  introKey?: string;
  sections: readonly LegalSection[];
}

export default function LegalPageContent({ namespace, titleKey, introKey, sections }: LegalPageContentProps) {
  const t = useTranslations(namespace);

  return (
    <>
      <PageHero title={t(titleKey)} subtitle={introKey ? t(introKey) : undefined} />

      {/* Sections. A rise without a fade: the first paragraphs can be the LCP,
          and an opacity 0 start would hide them until hydration. */}
      <div className="bg-brand-beige text-stone-custom">
        {sections.map((section) => (
          <section key={section.titleKey} className="py-6 first:pt-16 last:pb-20">
            <div className="container mx-auto max-w-3xl px-6">
              <motion.h2
                className="mb-8 text-2xl font-bold tracking-tight sm:text-3xl"
                initial={{ y: 20 }}
                whileInView={{ y: 0 }}
                viewport={{ once: true, margin: "-80px" }}
                transition={{ duration: 0.5 }}
              >
                {t(section.titleKey)}
              </motion.h2>
              <div className="space-y-5">
                {section.paragraphs.map((pKey, j) => (
                  <motion.p
                    key={pKey}
                    className="text-base leading-relaxed text-stone-custom/80"
                    initial={{ y: 15 }}
                    whileInView={{ y: 0 }}
                    viewport={{ once: true, margin: "-60px" }}
                    transition={{ duration: 0.4, delay: j * 0.05 }}
                  >
                    {t.rich(pKey, DOCUMENT_TAGS)}
                  </motion.p>
                ))}
              </div>
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
