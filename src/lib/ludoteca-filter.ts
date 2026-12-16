// Ludoteca — filters over the BGG collection (pure). Used by the client to
// filter the streamed collection; kept here so it can be tested without React.

import type { BggGame } from "@/lib/bgg";
import { sortGames, type LudotecaSort } from "@/lib/ludoteca-sort";

export interface Filters {
  search: string;
  gameType: string[];
  rankTypes: string[];
  players: number[];
  duration: string[];
  weight: number[];
  age: number[];
  categories: string[];
  mechanics: string[];
}

export const DEFAULT_FILTERS: Filters = {
  search: "",
  gameType: ["boardgame"],
  rankTypes: [],
  players: [],
  duration: [],
  weight: [],
  age: [],
  categories: [],
  mechanics: [],
};

const DURATION_RANGES: Record<string, [number, number]> = {
  lt30: [0, 29],
  "30-60": [30, 60],
  "60-120": [61, 120],
  "120-180": [121, 180],
  "180-240": [181, 240],
  "240+": [241, Infinity],
};

/** The collection with its lookups and the options of the data-driven filters. */
export interface CollectionIndex {
  games: BggGame[];
  byId: Map<string, BggGame>;
  expansionToBase: Map<string, string>;
  rankTypes: string[];
  categories: string[];
  mechanics: string[];
}

const unique = (values: string[]) => [...new Set(values)].sort();

export function indexCollection(games: BggGame[]): CollectionIndex {
  const expansionToBase = new Map<string, string>();
  for (const game of games) {
    for (const exp of game.expansions) expansionToBase.set(exp.id, game.id);
  }
  return {
    games,
    byId: new Map(games.map((g) => [g.id, g])),
    expansionToBase,
    rankTypes: unique(games.flatMap((g) => g.rankTypes)),
    categories: unique(games.flatMap((g) => g.categories)),
    mechanics: unique(games.flatMap((g) => g.mechanics)),
  };
}

/** Games matching `search` (name or original name) and every active filter, in `sortBy` order. */
export function filterGames(index: CollectionIndex, search: string, filters: Filters, sortBy: LudotecaSort): BggGame[] {
  let result = [...index.games];
  const query = search.toLowerCase();

  if (query) {
    result = result.filter(
      (g) => g.name.toLowerCase().includes(query) || (g.originalName?.toLowerCase().includes(query) ?? false)
    );
  }

  if (filters.gameType.length > 0) {
    result = result.filter((g) => filters.gameType.includes(g.subtype));
  }

  if (filters.rankTypes.length > 0) {
    result = result.filter((g) => {
      let ranks = g.rankTypes;
      // An expansion without ranks of its own takes those of its base game.
      if (ranks.length === 0 && g.subtype === "boardgameexpansion") {
        const baseId = index.expansionToBase.get(g.id);
        const base = baseId ? index.byId.get(baseId) : undefined;
        if (base) ranks = base.rankTypes;
      }
      return filters.rankTypes.some((r) => ranks.includes(r));
    });
  }

  if (filters.players.length > 0) {
    result = result.filter((g) => filters.players.some((p) => g.minPlayers <= p && g.maxPlayers >= p));
  }

  if (filters.duration.length > 0) {
    result = result.filter(
      (g) =>
        g.playingTime > 0 &&
        filters.duration.some((d) => {
          const range = DURATION_RANGES[d];
          return range ? g.playingTime >= range[0] && g.playingTime <= range[1] : false;
        })
    );
  }

  if (filters.weight.length > 0) {
    result = result.filter((g) => g.weight > 0 && filters.weight.some((w) => Math.round(g.weight) === w));
  }

  if (filters.age.length > 0) {
    result = result.filter((g) => g.minAge > 0 && filters.age.some((a) => g.minAge <= a));
  }

  if (filters.categories.length > 0) {
    result = result.filter((g) => filters.categories.some((c) => g.categories.includes(c)));
  }

  if (filters.mechanics.length > 0) {
    result = result.filter((g) => filters.mechanics.some((m) => g.mechanics.includes(m)));
  }

  return sortGames(result, sortBy);
}
