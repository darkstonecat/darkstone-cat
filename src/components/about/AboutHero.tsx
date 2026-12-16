import { useTranslations } from "next-intl";
import PageHero from "@/components/PageHero";

export default function AboutHero() {
  const t = useTranslations("about_page");
  return <PageHero eyebrow={t("hero_subtitle")} title={t("hero_title")} subtitle={t("founded")} />;
}
