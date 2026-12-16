"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import dynamic from "next/dynamic";
import Image from "next/image";
import { AnimatePresence } from "motion/react";
import type { BggGame } from "@/lib/bgg";
import GameGrid from "./GameGrid";
import Pagination from "./Pagination";
import { useFilteredGames, type CollectionPromise, type GameQuery } from "./useCollection";

const GameDetailModal = dynamic(() => import("./GameDetailModal"), { ssr: false });

interface LudotecaResultsProps {
  collection: CollectionPromise;
  query: GameQuery;
  viewMode: "grid" | "list";
  currentPage: number;
  itemsPerPage: number;
  onPageChange: (page: number) => void;
  /** Moves to another page without scrolling (a page past the end). */
  onPageClamp: (page: number) => void;
  onItemsPerPageChange: (size: number) => void;
  onReset: () => void;
}

/**
 * The results column below the toolbar: game grid, pagination and the game
 * modal, or the error / empty / no-results message. Suspends until the
 * collection arrives; the page shows GameGridSkeleton meanwhile.
 */
export default function LudotecaResults({
  collection,
  query,
  viewMode,
  currentPage,
  itemsPerPage,
  onPageChange,
  onPageClamp,
  onItemsPerPageChange,
  onReset,
}: LudotecaResultsProps) {
  const t = useTranslations("ludoteca");
  const { result, index, games } = useFilteredGames(collection, query);
  const [selectedGame, setSelectedGame] = useState<BggGame | null>(null);
  const modalTriggerRef = useRef<HTMLElement | null>(null);

  const totalPages = Math.max(1, Math.ceil(games.length / itemsPerPage));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * itemsPerPage;
  const paginatedGames = games.slice(startIndex, startIndex + itemsPerPage);

  // A page past the end (an old URL, a narrower filter) moves to the last page.
  useEffect(() => {
    if (safePage !== currentPage) onPageClamp(safePage);
  }, [safePage, currentPage, onPageClamp]);

  if (result.error) {
    return <p className="mt-16 text-center text-lg text-stone-600">{t("error_loading")}</p>;
  }

  if (index.games.length === 0) {
    return <p className="mt-16 text-center text-lg text-stone-600">{t("empty_collection")}</p>;
  }

  return (
    <>
      {games.length === 0 ? (
        <div role="status" aria-live="polite" className="mt-16 text-center">
          <p className="text-lg text-stone-600">{t("no_results")}</p>
          <button
            onClick={onReset}
            className="mt-4 rounded-lg bg-stone-custom px-6 py-2 text-sm font-medium text-brand-white transition-opacity hover:opacity-80"
          >
            {t("filter_clear")}
          </button>
        </div>
      ) : (
        <>
          <GameGrid
            games={paginatedGames}
            viewMode={viewMode}
            onSelectGame={(game) => {
              modalTriggerRef.current = document.activeElement as HTMLElement;
              setSelectedGame(game);
            }}
          />

          <Pagination
            currentPage={safePage}
            totalPages={totalPages}
            totalItems={games.length}
            itemsPerPage={itemsPerPage}
            onPageChange={onPageChange}
            onItemsPerPageChange={onItemsPerPageChange}
          />

          <div className="mt-6 flex justify-center md:hidden">
            <a href="https://boardgamegeek.com/" target="_blank" rel="noopener noreferrer">
              <Image
                src="/images/logos/powered-by-bgg.png"
                alt="Powered by BoardGameGeek"
                width={144}
                height={42}
                quality={60}
                className="h-auto w-36 opacity-70 transition-opacity hover:opacity-100"
              />
            </a>
          </div>
        </>
      )}

      <AnimatePresence>
        {selectedGame && (
          <GameDetailModal
            game={selectedGame}
            allGames={index.byId}
            onClose={() => {
              setSelectedGame(null);
              requestAnimationFrame(() => modalTriggerRef.current?.focus());
            }}
          />
        )}
      </AnimatePresence>
    </>
  );
}

/** Number of games matching the query (suspends until the collection arrives). */
export function ResultCount({ collection, query, format }: { collection: CollectionPromise; query: GameQuery; format: (count: number) => string }) {
  const { games } = useFilteredGames(collection, query);
  return format(games.length);
}
