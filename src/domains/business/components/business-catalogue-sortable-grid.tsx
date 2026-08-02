"use client";

import { useCallback, useState } from "react";
import {
  DndContext,
  DragOverlay,
  useSensor,
  useSensors,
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
import { useTranslations } from "next-intl";

import {
  BUSINESS_CATALOGUE_CARD_SIZE_CLASS,
  BUSINESS_CATALOGUE_GRID_CLASS,
} from "@/domains/business/components/business-catalogue-grid";
import { BusinessCatalogueItemCard } from "@/domains/business/components/business-catalogue-item-card";
import { CatalogueAddItemTile } from "@/domains/business/components/catalogue-add-item-tile";
import type { CatalogueItem } from "@/domains/business/components/business-catalogue-utils";
import { dashboardDialogSortableDropTargetClass } from "@/domains/business/components/dashboard-dialog-styles";
import {
  pointerFirstCollisionDetection,
  readActiveDragWidth,
  readDragOverId,
  snapCenterToCursor,
  sortablePointerSensor,
  SORTABLE_POINTER_ACTIVATION,
} from "@/domains/business/lib/sortable-dnd";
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
  onDelete?: (entry: CatalogueItem) => void;
  editLabel?: string;
  deleteLabel?: string;
  isEntryEditing?: (entry: CatalogueItem) => boolean;
  formatCategory?: (category: string) => string;
  addLabel?: string;
  onAdd?: () => void;
  addDisabled?: boolean;
  addDisabledHint?: string;
}>;

export function BusinessCatalogueSortableGrid({
  gridRef,
  items,
  onReorder,
  onSelect,
  onEdit,
  onDelete,
  editLabel,
  deleteLabel,
  isEntryEditing,
  formatCategory,
  addLabel,
  onAdd,
  addDisabled = false,
  addDisabledHint,
}: BusinessCatalogueSortableGridProps) {
  const t = useTranslations("business");
  const [activeEntry, setActiveEntry] = useState<CatalogueItem | null>(null);
  const [activeCardWidth, setActiveCardWidth] = useState<number | undefined>(undefined);
  const [overEntryId, setOverEntryId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(sortablePointerSensor, { activationConstraint: SORTABLE_POINTER_ACTIVATION }),
  );

  const sortableIds = items.map(catalogEntryId);
  const isDragActive = activeEntry != null;

  const findGlobalIndex = useCallback(
    (id: string | number) =>
      items.findIndex((entry) => catalogEntryId(entry) === id),
    [items],
  );

  const handleDragStart = (event: DragStartEvent) => {
    const entry = items.find((item) => catalogEntryId(item) === event.active.id);
    setActiveEntry(entry ?? null);
    setOverEntryId(null);
    setActiveCardWidth(readActiveDragWidth(event));
  };

  const handleDragOver = (event: DragOverEvent) => {
    const nextId = readDragOverId(event.over?.id);
    setOverEntryId((current) => (current === nextId ? current : nextId));
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    setActiveEntry(null);
    setActiveCardWidth(undefined);
    setOverEntryId(null);

    const { active, over } = event;
    const fromGlobal = findGlobalIndex(active.id);
    if (fromGlobal < 0 || over?.id == null) return;

    const toGlobal = findGlobalIndex(over.id);
    if (toGlobal < 0 || fromGlobal === toGlobal) return;
    await onReorder(fromGlobal, toGlobal);
  };

  const handleDragCancel = () => {
    setActiveEntry(null);
    setActiveCardWidth(undefined);
    setOverEntryId(null);
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={pointerFirstCollisionDetection}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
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
              isDragActive={isDragActive}
              isDropTarget={overEntryId === catalogEntryId(entry)}
              onSelect={onSelect}
              onEdit={onEdit}
              onDelete={onDelete}
              editLabel={editLabel}
              deleteLabel={deleteLabel}
              isEditing={isEntryEditing?.(entry) ?? false}
              formatCategory={formatCategory}
            />
          ))}
          {addLabel ? (
            <CatalogueAddItemTile
              label={addLabel}
              onClick={onAdd ?? (() => undefined)}
              disabled={addDisabled || onAdd == null}
              disabledHint={addDisabledHint}
            />
          ) : null}
        </div>
      </SortableContext>

      <DragOverlay dropAnimation={null} modifiers={[snapCenterToCursor]}>
        {activeEntry ? (
          <div className="cursor-grabbing shadow-lg" style={activeCardWidth ? { width: activeCardWidth } : undefined}>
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
  isDragActive,
  isDropTarget,
  onSelect,
  onEdit,
  onDelete,
  editLabel,
  deleteLabel,
  isEditing = false,
  formatCategory,
}: {
  id: string;
  entry: CatalogueItem;
  isDragActive: boolean;
  isDropTarget: boolean;
  onSelect: (entry: CatalogueItem) => void;
  onEdit?: (entry: CatalogueItem) => void;
  onDelete?: (entry: CatalogueItem) => void;
  editLabel?: string;
  deleteLabel?: string;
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
  } = useSortable({
    id,
    animateLayoutChanges: () => false,
  });

  const style = isDragActive
    ? undefined
    : {
        transform: CSS.Transform.toString(transform),
        transition,
      };

  return (
    <div ref={setNodeRef} style={style} className="relative">
      {isDragging ? (
        <div
          className={cn(
            BUSINESS_CATALOGUE_CARD_SIZE_CLASS,
            "min-h-[16rem] rounded-2xl border border-dashed border-border/60 bg-muted/60",
            isDropTarget && dashboardDialogSortableDropTargetClass,
          )}
          aria-hidden
        />
      ) : (
        <BusinessCatalogueItemCard
          entry={entry}
          formatCategory={formatCategory}
          onSelect={onSelect}
          onEdit={onEdit}
          onDelete={onDelete}
          editable={Boolean(editLabel)}
          editLabel={editLabel}
          deleteLabel={deleteLabel}
          isEditing={isEditing}
          dragHandleProps={{ ...attributes, ...listeners }}
          dragHandleLabel={t("catalogue.dragHandle")}
          className={cn(isDropTarget && dashboardDialogSortableDropTargetClass)}
        />
      )}
    </div>
  );
}
