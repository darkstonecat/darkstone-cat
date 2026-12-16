import { useTranslations } from "next-intl";
import PageHero from "@/components/PageHero";

export default function ContactHero() {
  const t = useTranslations("contact_page");
  return <PageHero title={t("title")} subtitle={t("subtitle")} />;
}
