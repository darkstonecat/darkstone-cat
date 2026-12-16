import type { ReactNode, Ref } from "react";
import { useTranslations } from "next-intl";
import PageHero from "@/components/PageHero";

type AuthHeroProps = {
  titleKey: string;
  subtitleKey: string;
  namespace?: string;
  /** Rendered under the subtitle (e.g. the sign-up step overview). */
  children?: ReactNode;
  /** Makes the h1 focusable (`tabIndex=-1`) so a screen swap can move focus to it. */
  headingRef?: Ref<HTMLHeadingElement>;
};

/** PageHero with texts from one namespace (auth pages and the profile edit form). */
export default function AuthHero({ titleKey, subtitleKey, namespace = "auth", children, headingRef }: AuthHeroProps) {
  const t = useTranslations(namespace);
  return (
    <PageHero title={t(titleKey)} subtitle={t(subtitleKey)} headingRef={headingRef}>
      {children}
    </PageHero>
  );
}
