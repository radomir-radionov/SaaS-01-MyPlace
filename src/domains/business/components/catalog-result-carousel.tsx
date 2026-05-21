"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/shared/components/ui/button";
import { cn } from "@/shared/lib/utils";

const SCROLL_END_THRESHOLD_PX = 4;
const CAROUSEL_ROWS = 2;

type CatalogCarouselLayout = "business" | "item";

const CATALOG_CAROUSEL_COLUMN_CLASS: Record<CatalogCarouselLayout, string> = {
  business:
    "grid w-[min(100%,20rem)] shrink-0 snap-start grid-rows-2 gap-4 sm:w-[min(85%,22rem)]",
  item: "grid w-[min(100%,18rem)] shrink-0 snap-start grid-rows-2 gap-4 sm:w-[min(82%,20rem)]",
};

type CatalogResultCarouselProps<T extends { key: string }> = Readonly<{
  items: T[];
  renderItem: (item: T, index: number) => ReactNode;
  className?: string;
  rows?: number;
  layout?: CatalogCarouselLayout;
}>;

function chunkItemsIntoColumns<T>(items: T[], rows: number): T[][] {
  const columns: T[][] = [];
  for (let i = 0; i < items.length; i += rows) {
    columns.push(items.slice(i, i + rows));
  }
  return columns;
}

export function CatalogResultCarousel<T extends { key: string }>({
  items,
  renderItem,
  className,
  rows = CAROUSEL_ROWS,
  layout = "business",
}: CatalogResultCarouselProps<T>) {
  const t = useTranslations("home");
  const scrollRef = useRef<HTMLUListElement>(null);
  const [canScrollPrev, setCanScrollPrev] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(false);

  const itemsKey = useMemo(() => items.map((item) => item.key).join("\0"), [items]);
  const columns = useMemo(
    () => chunkItemsIntoColumns(items, rows),
    [items, rows],
  );

  const updateScrollState = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const { scrollLeft, scrollWidth, clientWidth } = el;
    setCanScrollPrev(scrollLeft > SCROLL_END_THRESHOLD_PX);
    setCanScrollNext(
      scrollLeft + clientWidth < scrollWidth - SCROLL_END_THRESHOLD_PX,
    );
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollLeft = 0;
    updateScrollState();
  }, [itemsKey, updateScrollState]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    updateScrollState();
    el.addEventListener("scroll", updateScrollState, { passive: true });
    const resizeObserver = new ResizeObserver(updateScrollState);
    resizeObserver.observe(el);

    return () => {
      el.removeEventListener("scroll", updateScrollState);
      resizeObserver.disconnect();
    };
  }, [items, updateScrollState]);

  const scrollByOneColumn = (direction: -1 | 1) => {
    const el = scrollRef.current;
    if (!el) return;

    const firstColumn = el.querySelector<HTMLElement>("li");
    const gap = Number.parseFloat(getComputedStyle(el).gap || "0") || 16;
    const step = firstColumn
      ? firstColumn.offsetWidth + gap
      : el.clientWidth * 0.85;

    el.scrollBy({ left: direction * step, behavior: "smooth" });
  };

  return (
    <div
      className={cn("relative scroll-mt-20", className)}
      role="region"
      aria-roledescription="carousel"
    >
      {canScrollPrev ? (
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="absolute left-2 top-1/2 z-10 size-10 shrink-0 -translate-y-1/2 rounded-full border border-border/80 bg-background shadow-md sm:left-3"
          onClick={() => scrollByOneColumn(-1)}
          aria-label={t("pagination.previous")}
        >
          <ChevronLeft className="size-5" aria-hidden />
        </Button>
      ) : null}

      <ul
        ref={scrollRef}
        className="business-filter-scroll flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth py-1 pl-1 pr-1"
      >
        {columns.map((columnItems, columnIndex) => (
          <li
            key={columnItems.map((item) => item.key).join("-")}
            className={CATALOG_CAROUSEL_COLUMN_CLASS[layout]}
          >
            {columnItems.map((item, rowIndex) => {
              const index = columnIndex * rows + rowIndex;
              return (
                <div key={item.key} className="flex h-full min-h-0 flex-col">
                  {renderItem(item, index)}
                </div>
              );
            })}
          </li>
        ))}
      </ul>

      {canScrollNext ? (
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="absolute right-2 top-1/2 z-10 size-10 shrink-0 -translate-y-1/2 rounded-full border border-border/80 bg-background shadow-md sm:right-3"
          onClick={() => scrollByOneColumn(1)}
          aria-label={t("pagination.next")}
        >
          <ChevronRight className="size-5" aria-hidden />
        </Button>
      ) : null}
    </div>
  );
}
