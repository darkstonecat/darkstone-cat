import type { ReactNode } from "react";
import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";
import { clientMessages, routeNamespacesFor } from "./client-messages";

/**
 * Nested provider that adds a route's own namespaces (`routeNamespacesFor`) to the
 * shared client messages. Messages are atomic in a nested provider, so it sends
 * the full merged set. See `src/i18n/client-messages.ts`.
 */
export default async function ScopedMessages({ route, children }: { route: string; children: ReactNode }) {
  const messages = await getMessages();
  return (
    <NextIntlClientProvider messages={clientMessages(messages, routeNamespacesFor(route))}>
      {children}
    </NextIntlClientProvider>
  );
}
