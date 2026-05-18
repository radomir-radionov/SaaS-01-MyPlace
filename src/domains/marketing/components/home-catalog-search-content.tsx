"use client";

import { useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { Input } from "@/shared/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/components/ui/select";
import { CatalogSearchBusinessCard } from "@/domains/business/components/catalog-search-business-card";
import { CatalogSearchItemCard } from "@/domains/business/components/catalog-search-item-card";
import {
  useCatalogFacets,
  useCatalogSearch,
} from "@/domains/business/queries";
import {
  CATALOG_SEARCH_QUERY_MIN,
  catalogSearchKindValues,
  type CatalogSearchKind,
} from "@/domains/business/schemas";
import { Loader2, Search } from "lucide-react";

const SEARCH_DEBOUNCE_MS = 350;
const CATEGORY_ALL = "__all__";

export function HomeCatalogSearchContent() {
  const t = useTranslations("home");
  const [input, setInput] = useState("");
  const [debounced, setDebounced] = useState("");
  const [kind, setKind] = useState<CatalogSearchKind>("all");
  const [category, setCategory] = useState(CATEGORY_ALL);

  const { data: facets, isLoading: facetsLoading } = useCatalogFacets();

  useEffect(() => {
    const id = window.setTimeout(() => setDebounced(input), SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(id);
  }, [input]);

  const trimmedDebounced = debounced.trim();
  const canSearch = trimmedDebounced.length >= CATALOG_SEARCH_QUERY_MIN;
  const categoryFilter =
    category === CATEGORY_ALL ? undefined : category;

  const { data, isPending, isError, isFetching } = useCatalogSearch({
    query: debounced,
    kind,
    category: categoryFilter,
  });

  const showLoading = canSearch && (isPending || isFetching);
  const resultItems = useMemo(() => {
    if (!data) return [];
    const items: Array<
      | { type: "business"; key: string; business: (typeof data.businesses)[number] }
      | { type: "service"; key: string; hit: (typeof data.services)[number] }
      | { type: "product"; key: string; hit: (typeof data.products)[number] }
    > = [];

    for (const business of data.businesses) {
      items.push({ type: "business", key: `b-${business.id}`, business });
    }
    for (const hit of data.services) {
      items.push({
        type: "service",
        key: `s-${hit.business.slug}-${hit.service.id}`,
        hit,
      });
    }
    for (const hit of data.products) {
      items.push({
        type: "product",
        key: `p-${hit.business.slug}-${hit.product.id}`,
        hit,
      });
    }
    return items;
  }, [data]);

  const showEmpty =
    canSearch &&
    !showLoading &&
    !isError &&
    data != null &&
    resultItems.length === 0;

  const kindLabels: Record<CatalogSearchKind, string> = {
    all: t("filters.typeAll"),
    businesses: t("filters.typeBusinesses"),
    services: t("filters.typeServices"),
    products: t("filters.typeProducts"),
  };

  return (
    <div className="mx-auto w-full max-w-5xl space-y-8">
      <div className="text-center">
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          {t("title")}
        </h1>
        <p className="mt-3 text-lg text-muted-foreground">{t("subtitle")}</p>
      </div>

      <div
        className="sticky top-16 z-20 -mx-3 mb-2 space-y-4 border-b border-border/60 bg-background/95 px-3 pb-4 pt-2 shadow-sm backdrop-blur supports-[backdrop-filter]:bg-background/80 md:top-0 md:-mx-5 md:px-5"
        role="search"
        aria-label={t("searchLabel")}
      >
        <label className="block">
          <span className="mb-2 block text-sm font-medium text-foreground">
            {t("searchLabel")}
          </span>
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <Input
              id="catalog-search"
              name="q"
              type="search"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t("searchPlaceholder")}
              className="bg-background pl-10"
              autoComplete="off"
            />
          </div>
          {!canSearch ? (
            <p className="mt-2 text-sm text-muted-foreground">{t("searchHint")}</p>
          ) : null}
        </label>

        <SearchFiltersRow
          kind={kind}
          category={category}
          facetsLoading={facetsLoading}
          categories={facets?.categories ?? []}
          kindLabels={kindLabels}
          onKindChange={setKind}
          onCategoryChange={setCategory}
          typeLabel={t("filters.typeLabel")}
          categoryLabel={t("filters.categoryLabel")}
          categoryAllLabel={t("filters.categoryAll")}
        />
      </div>

      {showLoading ? (
        <p className="flex items-center justify-center gap-2 py-12 text-muted-foreground">
          <Loader2 className="size-5 animate-spin" aria-hidden />
          {t("loading")}
        </p>
      ) : null}

      {canSearch && isError ? (
        <p className="py-8 text-center text-sm text-destructive" role="alert">
          {t("error")}
        </p>
      ) : null}

      {showEmpty ? (
        <p className="py-8 text-center text-sm text-muted-foreground">{t("empty")}</p>
      ) : null}

      {canSearch && resultItems.length > 0 ? (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {resultItems.map((item) => (
            <li key={item.key} className="min-h-0">
              {item.type === "business" ? (
                <CatalogSearchBusinessCard business={item.business} />
              ) : (
                <CatalogSearchItemCard hit={item.hit} />
              )}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function SearchFiltersRow({
  kind,
  category,
  facetsLoading,
  categories,
  kindLabels,
  onKindChange,
  onCategoryChange,
  typeLabel,
  categoryLabel,
  categoryAllLabel,
}: {
  kind: CatalogSearchKind;
  category: string;
  facetsLoading: boolean;
  categories: string[];
  kindLabels: Record<CatalogSearchKind, string>;
  onKindChange: (value: CatalogSearchKind) => void;
  onCategoryChange: (value: string) => void;
  typeLabel: string;
  categoryLabel: string;
  categoryAllLabel: string;
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="space-y-2">
        <span className="block text-sm font-medium text-foreground">
          {typeLabel}
        </span>
        <Select
          value={kind}
          onValueChange={(value) => onKindChange(value as CatalogSearchKind)}
        >
          <SelectTrigger className="bg-background" aria-label={typeLabel}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {catalogSearchKindValues.map((value) => (
              <SelectItem key={value} value={value}>
                {kindLabels[value]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <span className="block text-sm font-medium text-foreground">
          {categoryLabel}
        </span>
        <Select
          value={category}
          onValueChange={onCategoryChange}
          disabled={facetsLoading}
        >
          <SelectTrigger className="bg-background" aria-label={categoryLabel}>
            <SelectValue placeholder={categoryAllLabel} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={CATEGORY_ALL}>{categoryAllLabel}</SelectItem>
            {categories.map((name) => (
              <SelectItem key={name} value={name}>
                {name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
