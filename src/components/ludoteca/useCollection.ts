"use client";

import { use, useMemo } from "react";
import type { BggCollectionResult } from "@/lib/bgg";
import { filterGames, indexCollection, type CollectionIndex, type Filters } from "@/lib/ludoteca-filter";
import type { LudotecaSort } from "@/lib/ludoteca-sort";

export type CollectionPromise = Promise<BggCollectionResult>;

/** What the list shows: the debounced search, the filters and the order. */
export interface GameQuery {
  search: string;
  filters: Filters;
  sortBy: LudotecaSort;
}

// One index per collection result, shared by every component that reads it.
const indexes = new WeakMap<BggCollectionResult, CollectionIndex>();

/**
 * Reads the streamed collection. Suspends until BGG answers, so call it only
 * inside a <Suspense>: on the server the boundary streams its fallback first
 * and the real HTML later in the same response.
 */
export function useCollection(collection: CollectionPromise): { result: BggCollectionResult; index: CollectionIndex } {
  const result = use(collection);
  let index = indexes.get(result);
  if (!index) {
    index = indexCollection(result.games);
    indexes.set(result, index);
  }
  return { result, index };
}

/** The games matching `query`, once the collection is there (suspends until then). */
export function useFilteredGames(collection: CollectionPromise, { search, filters, sortBy }: GameQuery) {
  const { result, index } = useCollection(collection);
  const games = useMemo(() => filterGames(index, search, filters, sortBy), [index, search, filters, sortBy]);
  return { result, index, games };
}
