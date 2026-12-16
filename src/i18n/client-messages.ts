import type { AbstractIntlMessages } from "next-intl";

/**
 * Which translation namespaces reach the browser.
 *
 * `useTranslations` in a Server Component reads messages on the server, so the
 * client only needs the namespaces its Client Components use. The locale layout
 * used to send every namespace to every page (~130 KB of JSON in each RSC payload,
 * 46 KB of it the admin panel). Now the root provider sends the shared ones and
 * the routes below add theirs with a nested `NextIntlClientProvider` (messages are
 * atomic there, so each nested provider passes the full merged set).
 *
 * `tests/lib/client-messages.test.ts` walks the import graph of every route and
 * fails when a Client Component uses a namespace its route does not send.
 */

/** Used only by Server Components (metadata, the card check page): never sent. */
export const SERVER_ONLY_NAMESPACES = ["metadata", "verify"] as const;

/** Sent only on the routes that use them (see `routeNamespacesFor`). */
export const ROUTE_NAMESPACES = [
  "admin",
  "event_images",
  "profile",
  "legal_notice",
  "privacy_policy",
  "cookie_policy",
] as const;

export type RouteNamespace = (typeof ROUTE_NAMESPACES)[number];

const ROUTE_SCOPES: ReadonlyArray<{ prefix: string; namespaces: RouteNamespace[] }> = [
  { prefix: "/admin", namespaces: ["admin", "event_images"] },
  // `admin` too: LeaveAssociationDialog (/profile/details) is built on AdminDialog,
  // whose texts live under `admin.dialog_*`.
  { prefix: "/profile", namespaces: ["profile", "admin"] },
  { prefix: "/legal", namespaces: ["legal_notice"] },
  { prefix: "/privacy", namespaces: ["privacy_policy"] },
  { prefix: "/cookies", namespaces: ["cookie_policy"] },
];

/** Route namespaces available on a locale-less route path such as `/admin/members`. */
export function routeNamespacesFor(route: string): RouteNamespace[] {
  return ROUTE_SCOPES.filter(({ prefix }) => route === prefix || route.startsWith(`${prefix}/`)).flatMap(
    ({ namespaces }) => namespaces
  );
}

const EXCLUDED = new Set<string>([...SERVER_ONLY_NAMESPACES, ...ROUTE_NAMESPACES]);

/** The shared client namespaces plus the requested route namespaces. */
export function clientMessages(
  messages: AbstractIntlMessages,
  include: readonly RouteNamespace[] = []
): AbstractIntlMessages {
  const wanted = new Set<string>(include);
  return Object.fromEntries(
    Object.entries(messages).filter(([ns]) => !EXCLUDED.has(ns) || wanted.has(ns))
  );
}
