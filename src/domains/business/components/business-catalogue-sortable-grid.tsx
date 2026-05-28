"use client";

import { useCallback, useState } from "react";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  rectSortingStrategy,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useTranslations } from "next-intl";

import { BUSINESS_CATALOGUE_GRID_CLASS } from "@/domains/business/components/business-catalogue-grid";
import { BusinessCatalogueItemCard } from "@/domains/business/components/business-catalogue-item-card";
import type { CatalogueItem } from "@/domains/business/components/business-catalogue-utils";
import { cn } from "@/shared/lib/utils";

export function catalogEntryId(entry: CatalogueItem): string {
  return `${entry.kind}-${entry.item.id}`;
}

type BusinessCatalogueSortableGridProps = Readonly<{
  gridRef: React.RefObject<HTMLDivElement | null>;
  items: CatalogueItem[];
  onReorder: (fromGlobalIndex: number, toGlobalIndex: number) => void | Promise<void>;
  onSelect: (entry: CatalogueItem) => void;
  onEdit?: (entry: CatalogueItem) => void;
  editLabel?: string;
  isEntryEditing?: (entry: CatalogueItem) => boolean;
  formatCategory?: (category: string) => string;
}>;

export function BusinessCatalogueSortableGrid({
  gridRef,
  items,
  onReorder,
  onSelect,
  onEdit,
  editLabel,
  isEntryEditing,
  formatCategory,
}: BusinessCatalogueSortableGridProps) {
  const t = useTranslations("business");
  const [activeEntry, setActiveEntry] = useState<CatalogueItem | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
  );

  const sortableIds = items.map(catalogEntryId);

  const findGlobalIndex = useCallback(
    (id: string | number) =>
      items.findIndex((entry) => catalogEntryId(entry) === id),
    [items],
  );

  const handleDragStart = (event: DragStartEvent) => {
    const entry = items.find((item) => catalogEntryId(item) === event.active.id);
    setActiveEntry(entry ?? null);
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    setActiveEntry(null);

    const { active, over } = event;
    const fromGlobal = findGlobalIndex(active.id);
    if (fromGlobal < 0 || over?.id == null) return;

    const toGlobal = findGlobalIndex(over.id);
    if (toGlobal < 0 || fromGlobal === toGlobal) return;
    await onReorder(fromGlobal, toGlobal);
  };

  const handleDragCancel = () => {
    setActiveEntry(null);
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={handleDragStart}
      onDragEnd={(event) => void handleDragEnd(event)}
      onDragCancel={handleDragCancel}
    >
      <SortableContext items={sortableIds} strategy={rectSortingStrategy}>
        <div ref={gridRef} className={BUSINESS_CATALOGUE_GRID_CLASS}>
          {items.map((entry) => (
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
      className={cn(isDragging && "z-10 opacity-40")}
    >
      <BusinessCatalogueItemCard
        entry={entry}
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
