import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import PageHero from "@/components/PageHero";

interface LudotecaHeroProps {
  /** The game count line, streamed in by the page (it depends on BGG). */
  count: ReactNode;
}

export default function LudotecaHero({ count }: LudotecaHeroProps) {
  const t = useTranslations("ludoteca");

  return (
    <PageHero title={t("hero_title")} subtitle={t("hero_subtitle")}>
      <p className="mt-3 text-sm text-brand-white/55">{count}</p>
      <p className="mx-auto mt-5 max-w-5xl text-base leading-relaxed text-pretty text-brand-white/75 md:text-balance">
        {t("hero_intro")}
      </p>
    </PageHero>
  );
}
