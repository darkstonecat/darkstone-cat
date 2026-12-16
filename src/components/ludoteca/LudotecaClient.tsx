"use client";

import { Suspense, useState, useMemo, useCallback, useEffect, useRef, startTransition } from "react";
import { useSearchParams } from "next/navigation";
import { DOCUMENT_PARAM } from "@/lib/documents";
import { useTranslations } from "next-intl";
import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import { MdTune, MdSwapVert, MdGridView, MdViewList } from "react-icons/md";
import { DEFAULT_FILTERS, type Filters } from "@/lib/ludoteca-filter";
import { DEFAULT_LUDOTECA_SORT, isLudotecaSort, type LudotecaSort } from "@/lib/ludoteca-sort";
import { CollectionDataFilters } from "./DataFilters";
import FilterSidebar from "./FilterSidebar";
import LudotecaResults, { ResultCount } from "./LudotecaResults";
import { DataFiltersSkeleton, GameGridSkeleton } from "./LudotecaSkeletons";
import SortDropdown from "./SortDropdown";
import type { CollectionPromise, GameQuery } from "./useCollection";

const FOCUSABLE_SELECTOR =
  'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

interface LudotecaClientProps {
  /**
   * The BGG collection, still loading. Everything that does not depend on it
   * (filters, sort, view toggles) renders at once; the grid, the data-driven
   * filters and the counts wait inside their own <Suspense>.
   */
  collection: CollectionPromise;
}

const PAGE_SIZE_OPTIONS = [24, 48, 96, 192] as const;
const DEFAULT_PAGE_SIZE = 24;
const VALID_PAGE_SIZES = new Set(PAGE_SIZE_OPTIONS);

const VALID_GAME_TYPES = new Set(["boardgame", "boardgameexpansion"]);
const VALID_DURATIONS = new Set(["lt30", "30-60", "60-120", "120-180", "180-240", "240+"]);

function parseFiltersFromParams(params: Pick<URLSearchParams, "get" | "toString">): {
  filters: Filters;
  sortBy: LudotecaSort;
  viewMode: "grid" | "list";
  page: number;
  perPage: number;
} {
  const nums = (key: string) =>
    params.get(key)?.split(",").map(Number).filter((n) => !isNaN(n) && n > 0) ?? [];
  const strs = (key: string) =>
    params.get(key)?.split(",").filter(Boolean) ?? [];
  const type = params.get("type") ?? "";
  const sort = params.get("sort") ?? DEFAULT_LUDOTECA_SORT;
  const view = params.get("view");
  const pp = parseInt(params.get("pp") ?? "", 10);

  return {
    filters: {
      search: params.get("q") ?? "",
      gameType: type ? type.split(",").filter((t) => VALID_GAME_TYPES.has(t)) : ["boardgame"],
      rankTypes: strs("rank"),
      players: nums("players"),
      duration: strs("duration").filter((d) => VALID_DURATIONS.has(d)),
      weight: nums("weight").filter((w) => w >= 1 && w <= 5),
      age: nums("age"),
      categories: strs("cat"),
      mechanics: strs("mech"),
    },
    sortBy: isLudotecaSort(sort) ? sort : DEFAULT_LUDOTECA_SORT,
    viewMode: view === "list" ? "list" : "grid",
    page: Math.max(1, parseInt(params.get("page") ?? "1", 10) || 1),
    perPage: VALID_PAGE_SIZES.has(pp as typeof PAGE_SIZE_OPTIONS[number]) ? pp : DEFAULT_PAGE_SIZE,
  };
}

function serializeStateToUrl(
  debouncedSearch: string,
  filters: Filters,
  sortBy: string,
  viewMode: string,
  page: number,
  perPage: number
): void {
  const params = new URLSearchParams();
  if (debouncedSearch) params.set("q", debouncedSearch);
  if (filters.gameType.length > 0 && !(filters.gameType.length === 1 && filters.gameType[0] === "boardgame")) params.set("type", filters.gameType.join(","));
  if (filters.rankTypes.length) params.set("rank", filters.rankTypes.join(","));
  if (filters.players.length) params.set("players", filters.players.join(","));
  if (filters.duration.length) params.set("duration", filters.duration.join(","));
  if (filters.weight.length) params.set("weight", filters.weight.join(","));
  if (filters.age.length) params.set("age", filters.age.join(","));
  if (filters.categories.length) params.set("cat", filters.categories.join(","));
  if (filters.mechanics.length) params.set("mech", filters.mechanics.join(","));
  if (sortBy !== DEFAULT_LUDOTECA_SORT) params.set("sort", sortBy);
  if (viewMode !== "grid") params.set("view", viewMode);
  if (page > 1) params.set("page", String(page));
  if (perPage !== DEFAULT_PAGE_SIZE) params.set("pp", String(perPage));
  // An open association document (`?doc=`) is not ours: keep it, or the dialog would close.
  const doc = new URLSearchParams(window.location.search).get(DOCUMENT_PARAM);
  if (doc) params.set(DOCUMENT_PARAM, doc);
  const qs = params.toString();
  const url = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
  window.history.replaceState(null, "", url);
}

export default function LudotecaClient({ collection }: LudotecaClientProps) {
  const t = useTranslations("ludoteca");
  const searchParams = useSearchParams();

  // Parse URL params once to initialise state (lazy initialisers run only on first render)
  const initFromUrl = () =>
    searchParams.toString() ? parseFiltersFromParams(searchParams) : null;

  const [filters, setFilters] = useState<Filters>(() => initFromUrl()?.filters ?? DEFAULT_FILTERS);
  const [debouncedSearch, setDebouncedSearch] = useState(() => initFromUrl()?.filters.search ?? "");
  const [sortBy, setSortBy] = useState<LudotecaSort>(() => initFromUrl()?.sortBy ?? DEFAULT_LUDOTECA_SORT);
  const [viewMode, setViewMode] = useState<"grid" | "list">(() => initFromUrl()?.viewMode ?? "grid");
  const [itemsPerPage, setItemsPerPage] = useState(() => initFromUrl()?.perPage ?? DEFAULT_PAGE_SIZE);
  const [currentPage, setCurrentPage] = useState(() => initFromUrl()?.page ?? 1);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [mobileSortOpen, setMobileSortOpen] = useState(false);
  const resultsRef = useRef<HTMLDivElement>(null);
  const mobileFilterPanelRef = useRef<HTMLDivElement>(null);
  const mobileFilterBtnRef = useRef<HTMLButtonElement>(null);

  // Debounce search — wrapped in startTransition to avoid blocking the main thread
  useEffect(() => {
    const timer = setTimeout(() => {
      startTransition(() => setDebouncedSearch(filters.search));
    }, 300);
    return () => clearTimeout(timer);
  }, [filters.search]);

  const query = useMemo((): GameQuery => ({ search: debouncedSearch, filters, sortBy }), [debouncedSearch, filters, sortBy]);

  // Urgent, not a transition: the search field and the chips are controlled, and
  // while the collection loads a transition would be held until it arrives
  // (the results suspend), so what the visitor types would not show.
  const setFiltersAndReset = useCallback((newFilters: Filters) => {
    setFilters(newFilters);
    setCurrentPage(1);
  }, []);

  const resetFilters = useCallback(() => {
    setFilters(DEFAULT_FILTERS);
    setCurrentPage(1);
    startTransition(() => setDebouncedSearch(""));
  }, []);

  const handlePageChange = useCallback((page: number) => {
    setCurrentPage(page);
    resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  const handleItemsPerPageChange = useCallback((size: number) => {
    setItemsPerPage(size);
    setCurrentPage(1);
  }, []);

  // Sync state → URL
  useEffect(() => {
    serializeStateToUrl(debouncedSearch, filters, sortBy, viewMode, currentPage, itemsPerPage);
  }, [debouncedSearch, filters, sortBy, viewMode, currentPage, itemsPerPage]);

  // Focus trap for mobile filter panel
  useEffect(() => {
    if (!mobileFilterOpen) {
      mobileFilterBtnRef.current?.focus();
      return;
    }
    const panel = mobileFilterPanelRef.current;
    if (!panel) return;

    const FOCUSABLE = FOCUSABLE_SELECTOR;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Tab") return;
      const focusable = panel.querySelectorAll<HTMLElement>(FOCUSABLE);
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    // Focus first element on open
    const focusable = panel.querySelectorAll<HTMLElement>(FOCUSABLE);
    if (focusable.length > 0) focusable[0].focus();

    panel.addEventListener("keydown", handleKeyDown);
    return () => panel.removeEventListener("keydown", handleKeyDown);
  }, [mobileFilterOpen]);

  const hasActiveFilters = useMemo(
    () =>
      filters.search !== "" ||
      (filters.gameType.length !== 1 || filters.gameType[0] !== "boardgame") ||
      filters.rankTypes.length > 0 ||
      filters.players.length > 0 ||
      filters.duration.length > 0 ||
      filters.weight.length > 0 ||
      filters.age.length > 0 ||
      filters.categories.length > 0 ||
      filters.mechanics.length > 0,
    [filters]
  );

  const sortOptions = useMemo((): { value: LudotecaSort; label: string }[] => [
    { value: "added-desc", label: t("sort_added_desc") },
    { value: "name-asc", label: t("sort_name_asc") },
    { value: "name-desc", label: t("sort_name_desc") },
    { value: "rating-desc", label: t("sort_rating_desc") },
    { value: "rating-asc", label: t("sort_rating_asc") },
    { value: "weight-desc", label: t("sort_weight_desc") },
    { value: "weight-asc", label: t("sort_weight_asc") },
  ], [t]);

  // The filters whose options come from the collection: placeholders until it arrives.
  const dataFilters = (
    <Suspense fallback={<DataFiltersSkeleton />}>
      <CollectionDataFilters collection={collection} filters={filters} onFiltersChange={setFiltersAndReset} />
    </Suspense>
  );

  return (
    <div ref={resultsRef} className="container mx-auto max-w-7xl scroll-mt-16 px-4 pt-6 sm:px-6">
      {/* Mobile sticky bar */}
      <div className="sticky top-16 z-30 -mx-4 mb-4 flex gap-3 bg-brand-beige px-4 py-3 sm:-mx-6 sm:px-6 md:hidden">
        <button
          ref={mobileFilterBtnRef}
          onClick={() => setMobileFilterOpen(true)}
          aria-expanded={mobileFilterOpen}
          className="flex flex-1 items-center justify-center gap-2 rounded-full bg-brand-orange py-2.5 text-sm font-semibold text-white"
        >
          <MdTune className="h-4 w-4" />
          {t("btn_filter")}
          {hasActiveFilters && (
            <span className="ml-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-white/25 px-1 text-xs">
              {filters.rankTypes.length + filters.players.length + filters.duration.length + filters.weight.length + filters.age.length + filters.categories.length + filters.mechanics.length + (filters.gameType.includes("boardgameexpansion") ? 1 : 0)}
            </span>
          )}
        </button>
        <div className="relative flex-1">
          <button
            onClick={() => setMobileSortOpen(!mobileSortOpen)}
            className="flex w-full items-center justify-center gap-2 rounded-full border-2 border-brand-orange py-2.5 text-sm font-semibold text-brand-orange-text"
          >
            <MdSwapVert className="h-4 w-4" />
            {t("btn_sort")}
          </button>
          {mobileSortOpen && (
            <div className="absolute top-full left-0 right-0 z-10 mt-1 rounded-2xl border border-stone-200 bg-white shadow-lg">
              {sortOptions.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => {
                    setSortBy(opt.value);
                    setMobileSortOpen(false);
                    setCurrentPage(1);
                  }}
                  className={`w-full px-4 py-2.5 text-left text-sm transition-colors first:rounded-t-2xl last:rounded-b-2xl ${
                    sortBy === opt.value
                      ? "bg-brand-orange/10 font-semibold text-brand-orange-text"
                      : "text-stone-700 hover:bg-stone-50"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Two-column layout */}
      <div className="flex gap-8">
        {/* Desktop sidebar */}
        <aside className="hidden w-75 shrink-0 md:block">
          <div className="rounded-2xl border border-stone-200 bg-white p-6">
            <FilterSidebar
              filters={filters}
              onFiltersChange={setFiltersAndReset}
              onReset={resetFilters}
              hasActiveFilters={hasActiveFilters}
              dataFilters={dataFilters}
            />
          </div>
          <div className="mt-4 flex justify-center">
            <a href="https://boardgamegeek.com/" target="_blank" rel="noopener noreferrer">
              <Image
                src="/images/logos/powered-by-bgg.png"
                alt="Powered by BoardGameGeek"
                width={160}
                height={47}
                quality={60}
                className="h-auto w-40 opacity-70 transition-opacity hover:opacity-100"
              />
            </a>
          </div>
        </aside>

        {/* Results column */}
        <div className="min-w-0 flex-1">
          {/* Desktop toolbar */}
          <div className="mb-4 hidden items-center justify-between md:flex">
            <div className="flex items-center gap-3">
              <SortDropdown
                value={sortBy}
                options={sortOptions}
                onChange={(v) => {
                  if (isLudotecaSort(v)) setSortBy(v);
                  setCurrentPage(1);
                }}
                ariaLabel={t("btn_sort")}
              />
            </div>
            <div className="flex items-center gap-3">
              <div className="flex rounded-lg border border-stone-300 bg-white">
                <button
                  onClick={() => setViewMode("grid")}
                  aria-pressed={viewMode === "grid"}
                  className={`flex h-10 w-10 items-center justify-center rounded-l-lg transition-colors ${
                    viewMode === "grid"
                      ? "bg-stone-custom text-white"
                      : "text-stone-400 hover:text-stone-600"
                  }`}
                  aria-label={t("view_grid")}
                >
                  <MdGridView className="h-4 w-4" />
                </button>
                <button
                  onClick={() => setViewMode("list")}
                  aria-pressed={viewMode === "list"}
                  className={`flex h-10 w-10 items-center justify-center rounded-r-lg border-l border-stone-300 transition-colors ${
                    viewMode === "list"
                      ? "bg-stone-custom text-white"
                      : "text-stone-400 hover:text-stone-600"
                  }`}
                  aria-label={t("view_list")}
                >
                  <MdViewList className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Mobile view toggle */}
          <div className="mb-3 flex justify-end md:hidden">
            <div className="flex rounded-lg border border-stone-300 bg-white">
              <button
                onClick={() => setViewMode("grid")}
                aria-pressed={viewMode === "grid"}
                className={`flex h-10 w-10 items-center justify-center rounded-l-lg transition-colors ${
                  viewMode === "grid"
                    ? "bg-stone-custom text-white"
                    : "text-stone-400 hover:text-stone-600"
                }`}
                aria-label={t("view_grid")}
              >
                <MdGridView className="h-4 w-4" />
              </button>
              <button
                onClick={() => setViewMode("list")}
                aria-pressed={viewMode === "list"}
                className={`flex h-10 w-10 items-center justify-center rounded-r-lg border-l border-stone-300 transition-colors ${
                  viewMode === "list"
                    ? "bg-stone-custom text-white"
                    : "text-stone-400 hover:text-stone-600"
                }`}
                aria-label={t("view_list")}
              >
                <MdViewList className="h-4 w-4" />
              </button>
            </div>
          </div>

          <Suspense fallback={<GameGridSkeleton viewMode={viewMode} count={itemsPerPage} />}>
            <LudotecaResults
              collection={collection}
              query={query}
              viewMode={viewMode}
              currentPage={currentPage}
              itemsPerPage={itemsPerPage}
              onPageChange={handlePageChange}
              onPageClamp={setCurrentPage}
              onItemsPerPageChange={handleItemsPerPageChange}
              onReset={resetFilters}
            />
          </Suspense>
        </div>
      </div>

      {/* Mobile filter fullscreen panel */}
      <AnimatePresence>
        {mobileFilterOpen && (
          <motion.div
            ref={mobileFilterPanelRef}
            className="fixed inset-0 z-50 flex flex-col bg-white md:hidden"
            initial={{ x: "-100%" }}
            animate={{ x: 0 }}
            exit={{ x: "-100%" }}
            transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
          >
            <div className="flex-1 overflow-y-auto px-5 pt-5 pb-24">
              <FilterSidebar
                filters={filters}
                onFiltersChange={setFiltersAndReset}
                onReset={resetFilters}
                hasActiveFilters={hasActiveFilters}
                resultCount={
                  <Suspense fallback={null}>
                    <ResultCount collection={collection} query={query} format={(count) => t("results_count", { count, total: count })} />
                  </Suspense>
                }
                dataFilters={dataFilters}
                onClose={() => setMobileFilterOpen(false)}
                isMobile
              />
            </div>
            <div className="sticky bottom-0 border-t border-stone-200 bg-white p-4">
              <button
                onClick={() => setMobileFilterOpen(false)}
                className="w-full rounded-full bg-brand-orange py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90"
              >
                {t("filter_apply")}
                <Suspense fallback={null}>
                  {" "}
                  <ResultCount collection={collection} query={query} format={(count) => `(${count})`} />
                </Suspense>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
