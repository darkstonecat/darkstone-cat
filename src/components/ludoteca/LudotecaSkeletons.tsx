// Suspense fallbacks of /ludoteca while the BGG collection loads. Only the
// parts that depend on it wait: the header text is rendered at once.

const CARD_COUNT = 12;

/** Placeholder of the game count line, the same height as the text. */
export function CountSkeleton() {
  return <span aria-hidden="true" className="inline-block h-4 w-56 max-w-full animate-pulse rounded bg-brand-white/10 align-middle" />;
}

function CardSkeleton() {
  return (
    <div className="flex w-full flex-col overflow-hidden rounded-2xl border border-stone-200/50 bg-white">
      <div className="aspect-4/5 w-full animate-pulse bg-stone-200" />
      <div className="flex flex-1 flex-col gap-2.5 p-3">
        <div className="h-4 w-3/4 animate-pulse rounded bg-stone-200" />
        <div className="mt-auto flex flex-col gap-2">
          <div className="h-3 w-full animate-pulse rounded bg-stone-100" />
          <div className="h-1.5 w-16 animate-pulse rounded bg-stone-100" />
        </div>
      </div>
    </div>
  );
}

function FilterGroupSkeleton({ count, chip }: { count: number; chip: string }) {
  return (
    <div className="flex flex-wrap gap-2">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className={`h-9 animate-pulse rounded-full bg-stone-100 ${chip}`} />
      ))}
    </div>
  );
}

/** Placeholder of the filters and the game grid (same layout as LudotecaClient). */
export function CollectionSkeleton() {
  return (
    <div aria-hidden="true" className="container mx-auto max-w-7xl px-4 pt-6 sm:px-6">
      <div className="flex gap-8">
        <aside className="hidden w-75 shrink-0 md:block">
          <div className="flex flex-col gap-6 rounded-2xl border border-stone-200 bg-white p-6">
            <div className="h-10 w-full animate-pulse rounded-full bg-stone-100" />
            <hr className="border-stone-200" />
            <div className="h-4 w-24 animate-pulse rounded bg-stone-200" />
            <FilterGroupSkeleton count={3} chip="w-20" />
            <hr className="border-stone-200" />
            <div className="h-4 w-28 animate-pulse rounded bg-stone-200" />
            <FilterGroupSkeleton count={8} chip="w-9" />
            <hr className="border-stone-200" />
            <div className="h-4 w-32 animate-pulse rounded bg-stone-200" />
            <FilterGroupSkeleton count={5} chip="w-20" />
          </div>
        </aside>
        <div className="min-w-0 flex-1">
          <div className="mb-4 hidden items-center justify-between md:flex">
            <div className="h-4 w-32 animate-pulse rounded bg-stone-200" />
            <div className="h-9 w-40 animate-pulse rounded-lg bg-white" />
          </div>
          <div className="mt-4 grid grid-cols-2 gap-4 min-[1200px]:grid-cols-3">
            {Array.from({ length: CARD_COUNT }, (_, i) => (
              <CardSkeleton key={i} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
