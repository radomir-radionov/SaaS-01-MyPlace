"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  closestCenter,
  pointerWithin,
  useDroppable,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  rectSortingStrategy,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useTranslations } from "next-intl";

import { BUSINESS_CATALOGUE_GRID_CLASS } from "@/domains/business/components/business-catalogue-grid";
import { BusinessCatalogueItemCard } from "@/domains/business/components/business-catalogue-item-card";
import {
  CATALOGUE_PAGE_SIZE,
  type CatalogueItem,
} from "@/domains/business/components/business-catalogue-utils";
import { Button } from "@/shared/components/ui/button";
import { cn } from "@/shared/lib/utils";

const PAGE_DROP_PREV = "catalog-page-prev";
const PAGE_DROP_NEXT = "catalog-page-next";
const PAGE_STRIP_PREV = "catalog-page-strip-prev";
const PAGE_STRIP_NEXT = "catalog-page-strip-next";
const PAGE_HOVER_MS = 400;

const PAGE_DROP_IDS = new Set([
  PAGE_DROP_PREV,
  PAGE_DROP_NEXT,
  PAGE_STRIP_PREV,
  PAGE_STRIP_NEXT,
]);

function isPageDropId(id: string | number): boolean {
  return PAGE_DROP_IDS.has(String(id));
}

const catalogueCollisionDetection: CollisionDetection = (args) => {
  const pointerHits = pointerWithin(args);
  const pageHits = pointerHits.filter((collision) =>
    isPageDropId(collision.id),
  );
  if (pageHits.length > 0) return pageHits;
  return closestCenter(args);
};

function globalIndexForPageDrop(
  dropId: string,
  currentPage: number,
  pageSize: number,
  totalCount: number,
): number | null {
  if (dropId === PAGE_DROP_PREV || dropId === PAGE_STRIP_PREV) {
    if (currentPage <= 1) return null;
    return Math.max(0, (currentPage - 1) * pageSize - 1);
  }
  if (dropId === PAGE_DROP_NEXT || dropId === PAGE_STRIP_NEXT) {
    const nextPageStart = currentPage * pageSize;
    if (nextPageStart >= totalCount) return null;
    return nextPageStart;
  }
  return null;
}

export function catalogEntryId(entry: CatalogueItem): string {
  return `${entry.kind}-${entry.item.id}`;
}

type BusinessCatalogueSortableGridProps = Readonly<{
  gridRef: React.RefObject<HTMLDivElement | null>;
  pageItems: CatalogueItem[];
  visibleItems: CatalogueItem[];
  currentPage: number;
  totalPages: number;
  pageSize?: number;
  onReorder: (fromGlobalIndex: number, toGlobalIndex: number) => void | Promise<void>;
  onPageChange: (page: number) => void;
  onSelect: (entry: CatalogueItem) => void;
  onEdit?: (entry: CatalogueItem) => void;
  editLabel?: string;
  isEntryEditing?: (entry: CatalogueItem) => boolean;
  formatCategory?: (category: string) => string;
}>;

export function BusinessCatalogueSortableGrid({
  gridRef,
  pageItems,
  visibleItems,
  currentPage,
  totalPages,
  pageSize = CATALOGUE_PAGE_SIZE,
  onReorder,
  onPageChange,
  onSelect,
  onEdit,
  editLabel,
  isEntryEditing,
  formatCategory,
}: BusinessCatalogueSortableGridProps) {
  const t = useTranslations("business");
  const [activeEntry, setActiveEntry] = useState<CatalogueItem | null>(null);
  const pageHoverTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pageHoverTargetRef = useRef<string | null>(null);
  const currentPageRef = useRef(currentPage);

  useEffect(() => {
    currentPageRef.current = currentPage;
  }, [currentPage]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
  );

  const sortableIds = pageItems.map(catalogEntryId);

  const clearPageHoverTimer = useCallback(() => {
    if (pageHoverTimerRef.current) {
      clearTimeout(pageHoverTimerRef.current);
      pageHoverTimerRef.current = null;
    }
    pageHoverTargetRef.current = null;
  }, []);

  useEffect(() => () => clearPageHoverTimer(), [clearPageHoverTimer]);

  const findGlobalIndex = useCallback(
    (id: string | number) =>
      visibleItems.findIndex((entry) => catalogEntryId(entry) === id),
    [visibleItems],
  );

  const handleDragStart = (event: DragStartEvent) => {
    const entry = visibleItems.find(
      (item) => catalogEntryId(item) === event.active.id,
    );
    setActiveEntry(entry ?? null);
  };

  const schedulePageFlip = useCallback(
    (overId: string) => {
      if (pageHoverTargetRef.current === overId) return;

      clearPageHoverTimer();
      pageHoverTargetRef.current = overId;

      const page = currentPageRef.current;
      const isPrev =
        overId === PAGE_DROP_PREV || overId === PAGE_STRIP_PREV;
      const isNext =
        overId === PAGE_DROP_NEXT || overId === PAGE_STRIP_NEXT;

      if (isPrev && page <= 1) return;
      if (isNext && page >= totalPages) return;

      pageHoverTimerRef.current = setTimeout(() => {
        if (isPrev) {
          onPageChange(page - 1);
        } else if (isNext) {
          onPageChange(page + 1);
        }
        clearPageHoverTimer();
      }, PAGE_HOVER_MS);
    },
    [clearPageHoverTimer, onPageChange, totalPages],
  );

  const handleDragOver = (event: DragOverEvent) => {
    const overId = event.over?.id;
    if (overId == null || !isPageDropId(overId)) {
      clearPageHoverTimer();
      return;
    }
    schedulePageFlip(String(overId));
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    clearPageHoverTimer();
    setActiveEntry(null);

    const { active, over } = event;
    const fromGlobal = findGlobalIndex(active.id);
    if (fromGlobal < 0) return;

    let toGlobal: number | null = null;
    const overId = over?.id != null ? String(over.id) : null;

    if (overId && isPageDropId(overId)) {
      toGlobal = globalIndexForPageDrop(
        overId,
        currentPageRef.current,
        pageSize,
        visibleItems.length,
      );
    } else if (overId) {
      const overGlobal = findGlobalIndex(overId);
      if (overGlobal >= 0) toGlobal = overGlobal;
    }

    if (toGlobal == null || fromGlobal === toGlobal) return;
    await onReorder(fromGlobal, toGlobal);
  };

  const handleDragCancel = () => {
    clearPageHoverTimer();
    setActiveEntry(null);
  };

  const isDragging = activeEntry != null;
  const canDropOnPrevPage = currentPage > 1;
  const canDropOnNextPage = currentPage < totalPages;

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={catalogueCollisionDetection}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={(event) => void handleDragEnd(event)}
      onDragCancel={handleDragCancel}
    >
      {totalPages > 1 && isDragging && canDropOnPrevPage ? (
        <PageDropStrip
          id={PAGE_STRIP_PREV}
          label={t("catalogue.dropOnPreviousPage")}
        />
      ) : null}
      <SortableContext items={sortableIds} strategy={rectSortingStrategy}>
        <div
          ref={gridRef}
          className={BUSINESS_CATALOGUE_GRID_CLASS}
        >
          {pageItems.map((entry) => (
            <SortableCatalogueCard
              key={catalogEntryId(entry)}
              id={catalogEntryId(entry)}
              entry={entry}
              onSelect={onSelect}
              onEdit={onEdit}
              editLabel={editLabel}
              isEditing={isEntryEditing?.(entry) ?? false}
              formatCategory={formatCategory}
            />
          ))}
        </div>
      </SortableContext>
      {totalPages > 1 && isDragging && canDropOnNextPage ? (
        <PageDropStrip
          id={PAGE_STRIP_NEXT}
          label={t("catalogue.dropOnNextPage")}
        />
      ) : null}

      {totalPages > 1 ? (
        <nav
          className="flex flex-wrap items-center justify-center gap-3 pt-2"
          aria-label={t("catalogue.pagination.pageOf", {
            current: currentPage,
            total: totalPages,
          })}
        >
          <PageDropControl
            id={PAGE_DROP_PREV}
            disabled={!canDropOnPrevPage}
            ariaLabel={t("catalogue.dropOnPreviousPage")}
            isActive={isDragging}
            onClick={() => onPageChange(currentPage - 1)}
          >
            <ChevronLeft className="h-4 w-4" aria-hidden />
          </PageDropControl>
          <span className="font-mono text-xs font-bold uppercase tracking-widest text-brand-muted">
            {t("catalogue.pagination.pageOf", {
              current: currentPage,
              total: totalPages,
            })}
          </span>
          <PageDropControl
            id={PAGE_DROP_NEXT}
            disabled={!canDropOnNextPage}
            ariaLabel={t("catalogue.dropOnNextPage")}
            isActive={isDragging}
            onClick={() => onPageChange(currentPage + 1)}
          >
            <ChevronRight className="h-4 w-4" aria-hidden />
          </PageDropControl>
        </nav>
      ) : null}

      <DragOverlay>
        {activeEntry ? (
          <div className="rotate-1 scale-[1.02] shadow-lg">
            <BusinessCatalogueItemCard
              entry={activeEntry}
              onSelect={() => undefined}
              editable={Boolean(editLabel)}
              editLabel={editLabel}
              formatCategory={formatCategory}
            />
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}

function SortableCatalogueCard({
  id,
  entry,
  onSelect,
  onEdit,
  editLabel,
  isEditing = false,
  formatCategory,
}: {
  id: string;
  entry: CatalogueItem;
  onSelect: (entry: CatalogueItem) => void;
  onEdit?: (entry: CatalogueItem) => void;
  editLabel?: string;
  isEditing?: boolean;
  formatCategory?: (category: string) => string;
}) {
  const t = useTranslations("business");
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn("flex h-full", isDragging && "z-10 opacity-40")}
    >
      <BusinessCatalogueItemCard
        entry={entry}
        className="h-full"
        formatCategory={formatCategory}
        onSelect={onSelect}
        onEdit={onEdit}
        editable={Boolean(editLabel)}
        editLabel={editLabel}
        isEditing={isEditing}
        dragHandleProps={{ ...attributes, ...listeners }}
        dragHandleLabel={t("catalogue.dragHandle")}
      />
    </div>
  );
}

function PageDropStrip({ id, label }: { id: string; label: string }) {
  const { setNodeRef, isOver } = useDroppable({ id });

  return (
    <div
      ref={setNodeRef}
      className={cn(
        "mb-4 flex min-h-12 items-center justify-center rounded-xl border-2 border-dashed px-4 py-3 text-center text-xs font-bold uppercase tracking-widest transition-colors",
        isOver
          ? "border-brand-accent bg-brand-accent/15 text-brand-accent"
          : "border-brand-border bg-neutral-50/80 text-brand-muted",
      )}
      aria-label={label}
    >
      {label}
    </div>
  );
}

function PageDropControl({
  id,
  disabled,
  ariaLabel,
  isActive,
  onClick,
  children,
}: {
  id: string;
  disabled: boolean;
  ariaLabel: string;
  isActive: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  const { setNodeRef, isOver } = useDroppable({
    id,
    disabled: disabled && !isActive,
  });

  return (
    <Button
      ref={setNodeRef}
      type="button"
      variant="outline"
      size="icon"
      className={cn(
        "business-btn-secondary h-8 w-8 shrink-0 transition-colors",
        isOver && isActive && "border-brand-accent bg-brand-accent/10",
      )}
      disabled={disabled && !isActive}
      onClick={onClick}
      aria-label={ariaLabel}
    >
      {children}
    </Button>
  );
}
