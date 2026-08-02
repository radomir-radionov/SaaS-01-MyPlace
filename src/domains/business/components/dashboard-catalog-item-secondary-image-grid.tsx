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
  horizontalListSortingStrategy,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, ImagePlus, Trash2 } from "lucide-react";

import type { CatalogKind } from "@/domains/business/hooks/use-dashboard-page-catalog-edit";
import { CatalogImage } from "@/domains/business/components/catalog-image";
import { CatalogMediaPlaceholder } from "@/domains/business/components/catalog-media-placeholder";
import {
  dashboardDialogCatalogImageDragHandleClass,
  dashboardDialogCatalogImageRemoveButtonClass,
  dashboardDialogImageEmptyIconWrapClass,
  dashboardDialogSortableDropTargetClass,
} from "@/domains/business/components/dashboard-dialog-styles";
import {
  pointerFirstCollisionDetection,
  readActiveDragWidth,
  readDragOverId,
  snapCenterToCursor,
  sortablePointerSensor,
  SORTABLE_POINTER_ACTIVATION,
} from "@/domains/business/lib/sortable-dnd";
import { cn } from "@/shared/lib/utils";

const SECONDARY_SLOT_INDICES = [1, 2, 3, 4, 5] as const;

const secondaryImageSlotShellClass =
  "relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-lg border bg-muted transition-[background-color,border-color,box-shadow]";

type DashboardCatalogItemSecondaryImageGridProps = Readonly<{
  normalizedImages: readonly string[];
  kind: CatalogKind;
  disabled: boolean;
  /** Smaller thumbnails (e.g. under a large primary image in the item dialog). */
  compactSlots?: boolean;
  sortable: boolean;
  attachLabel: (index: number) => string;
  removeLabel: (index: number) => string;
  dragHandleLabel: string;
  onAttach: (index: number) => void;
  onRemove: (index: number) => void;
  onReorderSecondaries: (fromUrl: string, toUrl: string) => void;
}>;

type SecondaryImageSlotBaseProps = Readonly<{
  slotIndex: number;
  imageUrl: string;
  filledImageCount: number;
  kind: CatalogKind;
  disabled: boolean;
  compactSlots: boolean;
  attachLabel: string;
  removeLabel: string;
  onAttach: (index: number) => void;
  onRemove: (index: number) => void;
}>;

const catalogImageOverlayControlCompactClass = "left-0.5 top-0.5 size-5";

function secondarySlotCanAttach(
  slotIndex: number,
  filledImageCount: number,
  hasImage: boolean,
) {
  return hasImage || slotIndex === filledImageCount;
}

function SecondaryImageAttachButton({
  slotIndex,
  imageUrl,
  filledImageCount,
  kind,
  disabled,
  compactSlots,
  attachLabel,
  onAttach,
  isDropTarget = false,
}: SecondaryImageSlotBaseProps & Readonly<{ isDropTarget?: boolean }>) {
  const hasImage = imageUrl.length > 0;
  const canAttach = secondarySlotCanAttach(slotIndex, filledImageCount, hasImage);

  return (
    <button
      type="button"
      className={cn(
        secondaryImageSlotShellClass,
        hasImage
          ? "cursor-pointer hover:bg-muted/80"
          : canAttach
            ? "cursor-pointer border-dashed hover:bg-muted/80"
            : "cursor-not-allowed opacity-50",
        isDropTarget && dashboardDialogSortableDropTargetClass,
      )}
      disabled={disabled || !canAttach}
      onClick={() => onAttach(slotIndex)}
      aria-label={attachLabel}
    >
      {hasImage ? (
        <CatalogImage
          src={imageUrl}
          alt=""
          fill
          sizes="120px"
          className="object-cover"
          fallback={
            <CatalogMediaPlaceholder
              variant={kind === "service" ? "service" : "product"}
            />
          }
        />
      ) : (
        <span
          className={cn(
            dashboardDialogImageEmptyIconWrapClass,
            compactSlots
              ? canAttach
                ? "size-6"
                : "size-5 opacity-60"
              : canAttach
                ? "size-8 sm:size-9"
                : "size-7 opacity-60",
          )}
        >
          <ImagePlus
            className={cn(
              "text-neutral-700",
              compactSlots
                ? canAttach
                  ? "size-3"
                  : "size-2.5"
                : canAttach
                  ? "size-4"
                  : "size-3.5",
            )}
            strokeWidth={2}
            aria-hidden
          />
        </span>
      )}
    </button>
  );
}

type EmptySecondaryImageSlotProps = SecondaryImageSlotBaseProps;

function EmptySecondaryImageSlot(props: EmptySecondaryImageSlotProps) {
  return (
    <div className="relative">
      <SecondaryImageAttachButton {...props} imageUrl="" />
    </div>
  );
}

type SortableSecondaryImageSlotProps = SecondaryImageSlotBaseProps &
  Readonly<{
    sortable: boolean;
    dragHandleLabel: string;
    isDragActive: boolean;
    isDropTarget: boolean;
  }>;

function SortableSecondaryImageSlot({
  slotIndex,
  imageUrl,
  filledImageCount,
  kind,
  disabled,
  compactSlots,
  sortable,
  attachLabel,
  removeLabel,
  dragHandleLabel,
  isDragActive,
  isDropTarget,
  onAttach,
  onRemove,
}: SortableSecondaryImageSlotProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: imageUrl,
    disabled: !sortable || disabled,
    animateLayoutChanges: () => false,
  });

  const style = isDragActive
    ? undefined
    : {
        transform: CSS.Transform.toString(transform),
        transition,
      };

  return (
    <div ref={setNodeRef} style={style} className="group relative">
      {isDragging ? (
        <div
          className={cn(
            secondaryImageSlotShellClass,
            "border-dashed bg-muted/60",
            isDropTarget && dashboardDialogSortableDropTargetClass,
          )}
          aria-hidden
        />
      ) : (
        <SecondaryImageAttachButton
          slotIndex={slotIndex}
          imageUrl={imageUrl}
          filledImageCount={filledImageCount}
          kind={kind}
          disabled={disabled}
          compactSlots={compactSlots}
          attachLabel={attachLabel}
          removeLabel={removeLabel}
          onAttach={onAttach}
          onRemove={onRemove}
          isDropTarget={isDropTarget}
        />
      )}
      {sortable && !disabled && !isDragging ? (
        <button
          type="button"
          className={cn(
            dashboardDialogCatalogImageDragHandleClass,
            compactSlots && catalogImageOverlayControlCompactClass,
          )}
          aria-label={dragHandleLabel}
          {...attributes}
          {...listeners}
          onClick={(e) => e.stopPropagation()}
        >
          <GripVertical
            className={compactSlots ? "size-2.5" : "size-3.5"}
            aria-hidden
          />
        </button>
      ) : null}
      {!isDragging ? (
        <button
          type="button"
          className={cn(
            dashboardDialogCatalogImageRemoveButtonClass,
            compactSlots && catalogImageOverlayControlCompactClass,
          )}
          onClick={() => onRemove(slotIndex)}
          disabled={disabled}
          aria-label={removeLabel}
        >
          <Trash2
            className={compactSlots ? "size-2.5" : "size-3.5"}
            aria-hidden
          />
        </button>
      ) : null}
    </div>
  );
}

function SecondaryImageSlotOverlay({
  imageUrl,
  width,
}: Readonly<{
  imageUrl: string;
  width?: number;
}>) {
  return (
    <div className="cursor-grabbing shadow-lg" style={width ? { width } : undefined}>
      <div className={secondaryImageSlotShellClass}>
        <CatalogImage
          src={imageUrl}
          alt=""
          fill
          sizes="120px"
          className="object-cover"
          fallback={<CatalogMediaPlaceholder variant="product" />}
        />
      </div>
    </div>
  );
}

export function DashboardCatalogItemSecondaryImageGrid({
  normalizedImages,
  kind,
  disabled,
  compactSlots = false,
  sortable,
  attachLabel,
  removeLabel,
  dragHandleLabel,
  onAttach,
  onRemove,
  onReorderSecondaries,
}: DashboardCatalogItemSecondaryImageGridProps) {
  const secondaryImages = normalizedImages.slice(1);
  const [activeImageUrl, setActiveImageUrl] = useState<string | null>(null);
  const [activeSlotWidth, setActiveSlotWidth] = useState<number | undefined>(undefined);
  const [overImageUrl, setOverImageUrl] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(sortablePointerSensor, { activationConstraint: SORTABLE_POINTER_ACTIVATION }),
  );

  const findSecondaryIndex = useCallback(
    (url: string) => secondaryImages.indexOf(url),
    [secondaryImages],
  );

  const handleDragStart = (event: DragStartEvent) => {
    setActiveImageUrl(String(event.active.id));
    setOverImageUrl(null);
    setActiveSlotWidth(readActiveDragWidth(event));
  };

  const handleDragOver = (event: DragOverEvent) => {
    const nextId = readDragOverId(event.over?.id);
    setOverImageUrl((current) => (current === nextId ? current : nextId));
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveImageUrl(null);
    setActiveSlotWidth(undefined);
    setOverImageUrl(null);

    const { active, over } = event;
    if (over?.id == null) return;

    const fromUrl = String(active.id);
    const toUrl = String(over.id);
    if (fromUrl === toUrl) return;

    const fromIndex = findSecondaryIndex(fromUrl);
    const toIndex = findSecondaryIndex(toUrl);
    if (fromIndex < 0 || toIndex < 0) return;

    onReorderSecondaries(fromUrl, toUrl);
  };

  const handleDragCancel = () => {
    setActiveImageUrl(null);
    setActiveSlotWidth(undefined);
    setOverImageUrl(null);
  };

  const canSort = sortable && !disabled && secondaryImages.length > 1;
  const filledImageCount = normalizedImages.length;
  const isDragActive = activeImageUrl != null;

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={pointerFirstCollisionDetection}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
      onDragCancel={handleDragCancel}
    >
      <SortableContext
        items={secondaryImages}
        strategy={horizontalListSortingStrategy}
      >
        <div className={compactSlots ? undefined : "pb-1"}>
          <div
            className={cn(
              "grid gap-1",
              compactSlots
                ? "grid-cols-5"
                : "grid-cols-3 gap-1.5 min-[375px]:gap-2",
            )}
          >
            {SECONDARY_SLOT_INDICES.map((slotIndex) => {
              const imageUrl = normalizedImages[slotIndex] ?? "";
              const hasImage = imageUrl.length > 0;
              const sharedProps = {
                slotIndex,
                imageUrl,
                filledImageCount,
                kind,
                disabled,
                compactSlots,
                attachLabel: attachLabel(slotIndex),
                removeLabel: removeLabel(slotIndex),
                onAttach,
                onRemove,
              };

              if (hasImage) {
                return (
                  <SortableSecondaryImageSlot
                    key={slotIndex}
                    {...sharedProps}
                    sortable={canSort}
                    dragHandleLabel={dragHandleLabel}
                    isDragActive={isDragActive}
                    isDropTarget={overImageUrl === imageUrl}
                  />
                );
              }

              return <EmptySecondaryImageSlot key={slotIndex} {...sharedProps} imageUrl="" />;
            })}
          </div>
        </div>
      </SortableContext>

      <DragOverlay dropAnimation={null} modifiers={[snapCenterToCursor]}>
        {activeImageUrl ? (
          <SecondaryImageSlotOverlay imageUrl={activeImageUrl} width={activeSlotWidth} />
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
