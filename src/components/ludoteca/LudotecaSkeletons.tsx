// Placeholders of /ludoteca while the BGG collection loads. Only what depends
// on the collection waits: the header, the static filters and the toolbar are
// real from the first paint. Each placeholder has the size of what replaces
// it, so nothing moves when the games arrive (CLS).

import { Fragment } from "react";
import { useTranslations } from "next-intl";

/** How many cards stand in for the grid: enough to fill the first screen. */
const SKELETON_COUNT = 12;

const pulse = "animate-pulse rounded bg-stone-200";

/** Placeholder of the game count line, the same height as the text. */
export function CountSkeleton() {
  return <span aria-hidden="true" className="inline-block h-4 w-56 max-w-full animate-pulse rounded bg-brand-white/10 align-middle" />;
}

/** Same box as a GameCard: 4:5 cover, title (two lines below lg, where cards are narrow; one above), stats line, weight bar. */
function CardSkeleton() {
  return (
    <div className="flex w-full flex-col overflow-hidden rounded-2xl border border-stone-200/50 bg-white">
      <div className="aspect-4/5 w-full animate-pulse bg-stone-200" />
      <div className="flex flex-1 flex-col gap-1.5 p-3">
        <div className="flex h-[2.5em] flex-col justify-center text-sm leading-tight lg:h-[1.25em]">
          <div className={`h-3 w-3/4 ${pulse}`} />
        </div>
        <div className="mt-auto flex flex-col gap-1.5">
          <div className="flex h-4 items-center">
            <div className={`h-2.5 w-full bg-stone-100 ${pulse}`} />
          </div>
          <div className={`h-1.5 w-16 bg-stone-100 ${pulse}`} />
        </div>
      </div>
    </div>
  );
}

/** Same box as a GameListRow: 80 px thumbnail, one title line, stats line. */
function RowSkeleton() {
  return (
    <div className="flex w-full items-stretch gap-4 overflow-hidden rounded-2xl border border-stone-200/50 bg-white pr-3">
      <div className="aspect-square w-20 shrink-0 animate-pulse bg-stone-200" />
      <div className="flex min-w-0 flex-1 flex-col justify-center gap-1.5 py-3">
        <div className="flex h-5 items-center">
          <div className={`h-3 w-1/2 ${pulse}`} />
        </div>
        <div className="flex h-4 items-center">
          <div className={`h-2.5 w-2/3 bg-stone-100 ${pulse}`} />
        </div>
      </div>
    </div>
  );
}

/** Stands in for GameGrid in the chosen view, with the same wrapper classes. */
export function GameGridSkeleton({ viewMode, count = SKELETON_COUNT }: { viewMode: "grid" | "list"; count?: number }) {
  const t = useTranslations("ludoteca");
  const items = Array.from({ length: Math.min(count, SKELETON_COUNT) }, (_, i) => i);
  return (
    <div role="status">
      <span className="sr-only">{t("loading_games")}</span>
      {viewMode === "list" ? (
        <div aria-hidden="true" className="mt-4 flex flex-col gap-3">
          {items.map((i) => (
            <RowSkeleton key={i} />
          ))}
        </div>
      ) : (
        <div aria-hidden="true" className="mt-4 grid grid-cols-2 gap-4 min-[1200px]:grid-cols-3">
          {items.map((i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * Stands in for DataFilters: the three groups with their real titles and a
 * box the height of the select (h-10). Fragment children, like DataFilters.
 */
export function DataFiltersSkeleton() {
  const t = useTranslations("ludoteca");
  return (
    <>
      {(["filter_rank_title", "filter_categories_title", "filter_mechanics_title"] as const).map((key) => (
        <Fragment key={key}>
          <hr className="border-stone-200" />
          <div>
            <h2 className="mb-2.5 text-sm font-bold tracking-tight text-stone-custom">{t(key)}</h2>
            <div aria-hidden="true" className="h-10 w-full animate-pulse rounded-lg border border-stone-200 bg-stone-100" />
          </div>
        </Fragment>
      ))}
    </>
  );
}
