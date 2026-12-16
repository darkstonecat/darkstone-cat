import type { ReactNode } from "react";
import ScopedMessages from "@/i18n/ScopedMessages";

/** Adds the member area's client translations (`profile`, plus `admin` for AdminDialog). */
export default function ProfileLayout({ children }: { children: ReactNode }) {
  return <ScopedMessages route="/profile">{children}</ScopedMessages>;
}
