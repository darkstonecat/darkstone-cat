"use client";

import { useTranslations } from "next-intl";
import type { Filters } from "@/lib/ludoteca-filter";
import SearchableMultiSelect from "./SearchableMultiSelect";
import { useCollection, type CollectionPromise } from "./useCollection";

export interface DataFilterOptions {
  rankTypes: string[];
  categories: string[];
  mechanics: string[];
}

interface DataFiltersProps {
  options: DataFilterOptions;
  filters: Filters;
  onFiltersChange: (filters: Filters) => void;
}

/**
 * The filters whose options come from the collection: rank, categories and
 * mechanics. A group with no options is not shown. Fragment children, so they
 * sit in FilterSidebar's column like the static groups.
 */
export default function DataFilters({ options, filters, onFiltersChange }: DataFiltersProps) {
  const t = useTranslations("ludoteca");
  const update = <K extends keyof Filters>(key: K, value: Filters[K]) => onFiltersChange({ ...filters, [key]: value });
  const selectedLabel = (n: number) => t("filter_selected_count", { count: n });

  return (
    <>
      {options.rankTypes.length > 0 && (
        <>
          <hr className="border-stone-200" />
          <div>
            <h2 className="mb-2.5 text-sm font-bold tracking-tight text-stone-custom">{t("filter_rank_title")}</h2>
            <SearchableMultiSelect
              options={options.rankTypes}
              selected={filters.rankTypes}
              onChange={(v) => update("rankTypes", v)}
              placeholder={t("filter_select_placeholder")}
              searchPlaceholder={t("filter_rank_placeholder")}
              selectedLabel={selectedLabel}
              label={t("filter_rank_title")}
              optionLabel={(rank) => t(`filter_rank_${rank}`)}
            />
          </div>
        </>
      )}

      {options.categories.length > 0 && (
        <>
          <hr className="border-stone-200" />
          <div>
            <h2 className="mb-2.5 text-sm font-bold tracking-tight text-stone-custom">{t("filter_categories_title")}</h2>
            <SearchableMultiSelect
              options={options.categories}
              selected={filters.categories}
              onChange={(v) => update("categories", v)}
              placeholder={t("filter_select_placeholder")}
              searchPlaceholder={t("filter_categories_placeholder")}
              selectedLabel={selectedLabel}
              label={t("filter_categories_title")}
            />
          </div>
        </>
      )}

      {options.mechanics.length > 0 && (
        <>
          <hr className="border-stone-200" />
          <div>
            <h2 className="mb-2.5 text-sm font-bold tracking-tight text-stone-custom">{t("filter_mechanics_title")}</h2>
            <SearchableMultiSelect
              options={options.mechanics}
              selected={filters.mechanics}
              onChange={(v) => update("mechanics", v)}
              placeholder={t("filter_select_placeholder")}
              searchPlaceholder={t("filter_mechanics_placeholder")}
              selectedLabel={selectedLabel}
              label={t("filter_mechanics_title")}
            />
          </div>
        </>
      )}
    </>
  );
}

/** DataFilters fed by the streamed collection (suspends until it arrives). */
export function CollectionDataFilters({ collection, ...props }: Omit<DataFiltersProps, "options"> & { collection: CollectionPromise }) {
  const { index } = useCollection(collection);
  return <DataFilters options={index} {...props} />;
}
