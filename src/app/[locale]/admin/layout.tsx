import type { Metadata } from "next";
import type { ReactNode } from "react";
import { requireRole } from "@/lib/admin/guard";
import { createClient } from "@/lib/supabase/server";
import NavBar from "@/components/NavBar";
import Footer from "@/components/Footer";
import ScrollToTop from "@/components/ScrollToTop";
import AdminHeader from "@/components/admin/AdminHeader";
import AdminSidebar from "@/components/admin/nav/AdminSidebar";
import { isSuperadmin } from "@/lib/auth/roles";
import ScopedMessages from "@/i18n/ScopedMessages";

// Every admin view is private: pages add their own title/description on top of this.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

/**
 * Shell of the admin panel: navbar, compact dark header, then the grouped sidebar (from `lg`) next
 * to the page content, footer (docs/features/admin-panel/navigation.md). Pages keep their own
 * `max-w-[1120px]` container inside the content column.
 * The guard runs here (404 for anyone without a board role) and again, memoised per request,
 * in every page. The layout cannot read the pathname, so a session that expired between the
 * proxy and this render comes back to `/admin` after login.
 */
export default async function AdminLayout({ children }: { children: ReactNode }) {
  const actor = await requireRole("board");

  const supabase = await createClient();
  const { data: member } = await supabase
    .from("members")
    .select("first_name, last_name")
    .eq("id", actor.id)
    .single();
  const memberName = [member?.first_name, member?.last_name].filter(Boolean).join(" ");

  return (
    <ScopedMessages route="/admin">
      <main id="main-content" className="relative flex min-h-screen flex-col font-sans selection:bg-stone-300">
        <NavBar />
        <AdminHeader memberName={memberName} role={actor.role} />
        <section className="flex-1 bg-brand-beige pb-20">
          <div className="lg:mx-auto lg:flex lg:max-w-[1360px] lg:items-start lg:gap-2 lg:px-6">
            <AdminSidebar isSuperadmin={isSuperadmin(actor.role)} />
            <div className="min-w-0 flex-1">{children}</div>
          </div>
        </section>
        <Footer />
        <ScrollToTop />
      </main>
    </ScopedMessages>
  );
}
