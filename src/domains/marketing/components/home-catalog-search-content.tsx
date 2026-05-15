"use client";

import {useEffect, useMemo, useState} from "react";
import {useTranslations} from "next-intl";
import {Link} from "@/shared/i18n/navigation";
import {Input} from "@/shared/components/ui/input";
import {Card, CardContent, CardHeader, CardTitle} from "@/shared/components/ui/card";
import {useCatalogSearch} from "@/domains/business/queries";
import {CATALOG_SEARCH_QUERY_MIN} from "@/domains/business/schemas";
import {Loader2, Package, Search, Store, Wrench} from "lucide-react";

const SEARCH_DEBOUNCE_MS = 350;

export function HomeCatalogSearchContent() {
  const t = useTranslations("home");
  const [input, setInput] = useState("");
  const [debounced, setDebounced] = useState("");

  useEffect(() => {
    const id = window.setTimeout(() => setDebounced(input), SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(id);
  }, [input]);

  const trimmedDebounced = debounced.trim();
  const canSearch = trimmedDebounced.length >= CATALOG_SEARCH_QUERY_MIN;
  const {data, isPending, isError, isFetching} = useCatalogSearch(debounced);

  const showLoading = canSearch && (isPending || isFetching);
  const showEmpty =
    canSearch &&
    !showLoading &&
    !isError &&
    data != null &&
    data.businesses.length === 0 &&
    data.services.length === 0 &&
    data.goods.length === 0;

  const hasAnyResults = useMemo(() => {
    if (!data) return false;
    return (
      data.businesses.length > 0 ||
      data.services.length > 0 ||
      data.goods.length > 0
    );
  }, [data]);

  return (
    <div className="mx-auto w-full max-w-4xl space-y-10">
      <div className="text-center">
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          {t("title")}
        </h1>
        <p className="mt-3 text-lg text-muted-foreground">{t("subtitle")}</p>
      </div>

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
            className="pl-10"
            autoComplete="off"
          />
        </div>
        {!canSearch ? (
          <p className="mt-2 text-sm text-muted-foreground">{t("searchHint")}</p>
        ) : null}
      </label>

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

      {hasAnyResults && data ? (
        <div className="space-y-8">
          {data.businesses.length > 0 ? (
            <section aria-labelledby="search-owners-heading">
              <h2
                id="search-owners-heading"
                className="mb-3 flex items-center gap-2 text-lg font-semibold"
              >
                <Store className="size-5 text-primary" aria-hidden />
                {t("sections.owners")}
              </h2>
              <ul className="grid gap-3 sm:grid-cols-2">
                {data.businesses.map((b) => (
                  <li key={b.id}>
                    <Card>
                      <CardHeader className="pb-2">
                        <CardTitle className="text-base">{b.name}</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="line-clamp-2 text-sm text-muted-foreground">
                          {b.description}
                        </p>
                        <Link
                          href={`/business/${b.slug}`}
                          className="mt-3 inline-block text-sm font-medium text-primary hover:underline"
                        >
                          {t("viewPage")}
                        </Link>
                      </CardContent>
                    </Card>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {data.services.length > 0 ? (
            <section aria-labelledby="search-services-heading">
              <h2
                id="search-services-heading"
                className="mb-3 flex items-center gap-2 text-lg font-semibold"
              >
                <Wrench className="size-5 text-primary" aria-hidden />
                {t("sections.services")}
              </h2>
              <ul className="grid gap-3 sm:grid-cols-2">
                {data.services.map(({service, business}) => (
                  <li key={`${business.slug}-${service.id}`}>
                    <Card>
                      <CardHeader className="pb-2">
                        <CardTitle className="text-base">{service.name}</CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-1 text-sm">
                        <p className="text-muted-foreground">
                          {t("fromSeller", {name: business.name})}
                        </p>
                        <p className="font-medium tabular-nums">
                          {t("price", {price: service.price})}
                          {service.duration > 0
                            ? ` · ${t("duration", {minutes: service.duration})}`
                            : null}
                        </p>
                        <Link
                          href={`/business/${business.slug}`}
                          className="inline-block font-medium text-primary hover:underline"
                        >
                          {t("viewPage")}
                        </Link>
                      </CardContent>
                    </Card>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {data.goods.length > 0 ? (
            <section aria-labelledby="search-goods-heading">
              <h2
                id="search-goods-heading"
                className="mb-3 flex items-center gap-2 text-lg font-semibold"
              >
                <Package className="size-5 text-primary" aria-hidden />
                {t("sections.goods")}
              </h2>
              <ul className="grid gap-3 sm:grid-cols-2">
                {data.goods.map(({good, business}) => (
                  <li key={`${business.slug}-${good.id}`}>
                    <Card>
                      <CardHeader className="pb-2">
                        <CardTitle className="text-base">{good.name}</CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-1 text-sm">
                        <p className="text-muted-foreground">
                          {t("fromSeller", {name: business.name})}
                        </p>
                        <p className="font-medium tabular-nums">
                          {t("price", {price: good.price})}
                        </p>
                        <Link
                          href={`/business/${business.slug}`}
                          className="inline-block font-medium text-primary hover:underline"
                        >
                          {t("viewPage")}
                        </Link>
                      </CardContent>
                    </Card>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
