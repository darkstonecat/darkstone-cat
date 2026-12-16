// The parts of /ludoteca that depend on the BGG collection. The page starts the
// one fetch and hands the promise to these, each inside its own <Suspense>, so
// the header never waits for BGG (a cold cache can poll on 202 for over 30 s).

import { getTranslations } from "next-intl/server";
import type { BggCollectionResult } from "@/lib/bgg";
import { serializeJsonLd } from "@/lib/seo";
import LudotecaClient from "./LudotecaClient";

type CollectionPromise = Promise<BggCollectionResult>;

/** "N jocs base · M amb expansions", shown in the header. */
export async function LudotecaCount({ data, locale }: { data: CollectionPromise; locale: string }) {
  const [collection, t] = await Promise.all([data, getTranslations({ locale, namespace: "ludoteca" })]);
  return t("hero_count", { base: collection.baseCount, total: collection.totalWithExpansions });
}

/** The filters and the game grid, plus the ItemList JSON-LD of the first 50 base games. */
export async function LudotecaCollection({ data, listName }: { data: CollectionPromise; listName: string }) {
  const collection = await data;
  const baseGames = collection.games.filter((g) => g.subtype !== "boardgameexpansion");
  const itemListJsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: listName,
    numberOfItems: baseGames.length,
    itemListElement: baseGames.slice(0, 50).map((game, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: game.name,
      url: `https://boardgamegeek.com/boardgame/${game.id}`,
    })),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(itemListJsonLd) }} />
      <LudotecaClient games={collection.games} error={collection.error} />
    </>
  );
}
