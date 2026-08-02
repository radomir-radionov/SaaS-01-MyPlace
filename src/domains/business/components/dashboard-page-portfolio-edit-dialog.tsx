"use client";

import { useCallback, useEffect, useRef, useState } from "react";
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
import { GripVertical, ImagePlus, Loader2, Plus, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import type { BusinessPublic } from "@/domains/business/schemas";
import { mergeSocialLinksWithPortfolio } from "@/domains/business/lib/portfolio-gallery";
import {
  pointerFirstCollisionDetection,
  readActiveDragWidth,
  readDragOverId,
  snapCenterToCursor,
  sortablePointerSensor,
  SORTABLE_POINTER_ACTIVATION,
} from "@/domains/business/lib/sortable-dnd";
import { useUpdateBusiness } from "@/domains/business/mutations";
import { useUploadPortfolioImage } from "@/domains/business/mutations/use-upload-portfolio-image";
import {
  MAX_PORTFOLIO_IMAGES,
  portfolioImageFileError,
} from "@/domains/business/portfolio-image-constants";
import { ApiError } from "@/domains/business/queries/api-client";
import { CatalogImage } from "@/domains/business/components/catalog-image";
import { CatalogMediaPlaceholder } from "@/domains/business/components/catalog-media-placeholder";
import {
  BUSINESS_CATALOGUE_CARD_IMAGE_CLASS,
} from "@/domains/business/components/business-catalogue-grid";
import {
  dashboardDialogImageEmptyIconWrapClass,
  dashboardDialogImageHoverOverlayClass,
  dashboardDialogSortableDropTargetClass,
  dashboardDialogCatalogImageDragHandleClass,
  dashboardDialogPortfolioRemoveButtonClass,
  dashboardDialogHeaderClass,
  dashboardDialogBodyScrollClass,
  dashboardDialogFooterActionsClass,
  dashboardDialogFooterClass,
  dashboardDialogFormStackBottomClass,
  dashboardDialogMessageClass,
} from "@/domains/business/components/dashboard-dialog-styles";
import { Button } from "@/shared/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTitleRow,
} from "@/shared/components/ui/dialog";
import { popupDialogContentClass } from "@/shared/components/ui/popup-layout";
import { cn } from "@/shared/lib/utils";

const MAX_IMAGES = MAX_PORTFOLIO_IMAGES;

type PortfolioImageEntry = Readonly<{
  id: string;
  url: string;
  previewUrl?: string;
  isUploading: boolean;
}>;

type DashboardPagePortfolioEditDialogProps = Readonly<{
  open: boolean;
  onOpenChange: (open: boolean) => void;
  business: BusinessPublic;
  slug: string;
  initialImages: string[];
  previewOnly?: boolean;
}>;

const PORTFOLIO_SLOT_IMAGE_WIDTH_PX = 240;

function portfolioSlotClassName(hasImage: boolean) {
  return cn(
    BUSINESS_CATALOGUE_CARD_IMAGE_CLASS,
    "rounded-lg border bg-muted",
    !hasImage && "border-dashed",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
  );
}

function entriesFromUrls(urls: readonly string[]): PortfolioImageEntry[] {
  return urls.slice(0, MAX_IMAGES).map((url) => ({
    id: url,
    url,
    isUploading: false,
  }));
}

function revokePreview(entry: PortfolioImageEntry) {
  if (entry.previewUrl) {
    URL.revokeObjectURL(entry.previewUrl);
  }
}

function displayUrl(entry: PortfolioImageEntry) {
  return entry.previewUrl ?? entry.url;
}

type SortablePortfolioSlotProps = Readonly<{
  entry: PortfolioImageEntry;
  index: number;
  isSaving: boolean;
  isDragActive: boolean;
  isDropTarget: boolean;
  changeImageLabel: string;
  removeImageLabel: string;
  dragHandleLabel: string;
  sortable: boolean;
  onOpenFilePicker: (index: number) => void;
  onRemoveImage: (index: number) => void;
}>;

function SortablePortfolioSlot({
  entry,
  index,
  isSaving,
  isDragActive,
  isDropTarget,
  changeImageLabel,
  removeImageLabel,
  dragHandleLabel,
  sortable,
  onOpenFilePicker,
  onRemoveImage,
}: SortablePortfolioSlotProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: entry.id,
    disabled: !sortable,
    animateLayoutChanges: () => false,
  });

  const style =
    isDragActive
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
            portfolioSlotClassName(false),
            "bg-muted/60",
            isDropTarget && dashboardDialogSortableDropTargetClass,
          )}
          aria-hidden
        />
      ) : (
        <button
          type="button"
          className={cn(
            portfolioSlotClassName(true),
            "block w-full p-0 transition-[opacity,background-color,border-color,box-shadow]",
            !isSaving && "cursor-pointer hover:bg-muted/80",
            isSaving && "cursor-not-allowed opacity-60",
            isDropTarget && dashboardDialogSortableDropTargetClass,
          )}
          disabled={isSaving}
          onClick={() => onOpenFilePicker(index)}
          aria-label={changeImageLabel}
        >
          <div className="pointer-events-none size-full">
            <CatalogImage
              src={displayUrl(entry)}
              alt=""
              fill
              sizes={`${PORTFOLIO_SLOT_IMAGE_WIDTH_PX}px`}
              className="object-cover"
              fallback={
                <CatalogMediaPlaceholder
                  variant="gallery"
                  className="absolute inset-0 h-full w-full"
                  iconClassName="size-8"
                />
              }
            />
          </div>
          <span className={dashboardDialogImageHoverOverlayClass}>
            <span className={cn(dashboardDialogImageEmptyIconWrapClass, "size-9")}>
              <ImagePlus
                className="size-5 text-neutral-700"
                strokeWidth={2}
                aria-hidden
              />
            </span>
          </span>
        </button>
      )}
      {sortable && !isSaving && !isDragging ? (
        <button
          type="button"
          className={dashboardDialogCatalogImageDragHandleClass}
          aria-label={dragHandleLabel}
          {...attributes}
          {...listeners}
          onClick={(e) => e.stopPropagation()}
        >
          <GripVertical className="size-3.5" aria-hidden />
        </button>
      ) : null}
      {!isDragging ? (
        <button
          type="button"
          className={dashboardDialogPortfolioRemoveButtonClass}
          aria-label={removeImageLabel}
          disabled={isSaving}
          onClick={() => onRemoveImage(index)}
        >
          <Trash2 className="size-3.5" aria-hidden />
        </button>
      ) : null}
    </div>
  );
}

function PortfolioSlotOverlay({
  entry,
  changeImageLabel,
  width,
}: Readonly<{
  entry: PortfolioImageEntry;
  changeImageLabel: string;
  width?: number;
}>) {
  return (
    <div className="cursor-grabbing shadow-lg" style={width ? { width } : undefined}>
      <div className={portfolioSlotClassName(true)} aria-label={changeImageLabel}>
        <CatalogImage
          src={displayUrl(entry)}
          alt=""
          fill
          sizes={`${PORTFOLIO_SLOT_IMAGE_WIDTH_PX}px`}
          className="object-cover"
          fallback={
            <CatalogMediaPlaceholder
              variant="gallery"
              className="absolute inset-0 h-full w-full"
              iconClassName="size-8"
            />
          }
        />
      </div>
    </div>
  );
}

function DashboardPagePortfolioEditForm({
  onOpenChange,
  business,
  slug,
  initialImages,
  previewOnly = false,
}: Omit<DashboardPagePortfolioEditDialogProps, "open">) {
  const t = useTranslations("dashboard.pages.workspace");
  const tBusiness = useTranslations("business");
  const updateBusiness = useUpdateBusiness(business.id, slug);
  const uploadPortfolioImage = useUploadPortfolioImage(business.id);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const uploadTasksRef = useRef<Set<Promise<void>>>(new Set());
  const [pendingUploadIndex, setPendingUploadIndex] = useState<number | null>(null);
  const [allowMultiSelect, setAllowMultiSelect] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [entries, setEntries] = useState<PortfolioImageEntry[]>(() =>
    entriesFromUrls(initialImages),
  );
  const [activeEntry, setActiveEntry] = useState<PortfolioImageEntry | null>(null);
  const [activeSlotWidth, setActiveSlotWidth] = useState<number | undefined>(undefined);
  const [overEntryId, setOverEntryId] = useState<string | null>(null);
  const entriesRef = useRef(entries);

  const sensors = useSensors(
    useSensor(sortablePointerSensor, { activationConstraint: SORTABLE_POINTER_ACTIVATION }),
  );

  const sortable = !previewOnly && entries.length > 1;

  useEffect(() => {
    entriesRef.current = entries;
  }, [entries]);

  useEffect(() => {
    return () => {
      for (const entry of entriesRef.current) {
        revokePreview(entry);
      }
    };
  }, []);

  const isSaving = updateBusiness.isPending || isSubmitting;

  const canAddMore = entries.length < MAX_IMAGES;

  function openFilePicker(index: number, options?: Readonly<{ allowMultiple?: boolean }>) {
    if (previewOnly) {
      toast.info(t("previewSaveNotice"));
      return;
    }
    if (isSaving) return;
    setPendingUploadIndex(index);
    setAllowMultiSelect(options?.allowMultiple ?? false);
    fileInputRef.current?.click();
  }

  function removeImage(index: number) {
    setEntries((prev) => {
      const entry = prev[index];
      if (!entry) return prev;
      revokePreview(entry);
      return prev.filter((_, i) => i !== index);
    });
  }

  function reorderImages(fromIndex: number, toIndex: number) {
    setEntries((prev) => {
      if (fromIndex < 0 || toIndex < 0 || fromIndex >= prev.length || toIndex >= prev.length) {
        return prev;
      }
      const next = [...prev];
      const [moved] = next.splice(fromIndex, 1);
      if (!moved) return prev;
      next.splice(toIndex, 0, moved);
      return next;
    });
  }

  const findEntryIndex = useCallback(
    (id: string) => entries.findIndex((entry) => entry.id === id),
    [entries],
  );

  const handleDragStart = (event: DragStartEvent) => {
    const entry = entries.find((item) => item.id === event.active.id);
    setActiveEntry(entry ?? null);
    setOverEntryId(null);
    setActiveSlotWidth(readActiveDragWidth(event));
  };

  const handleDragOver = (event: DragOverEvent) => {
    const nextId = readDragOverId(event.over?.id);
    setOverEntryId((current) => (current === nextId ? current : nextId));
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveEntry(null);
    setActiveSlotWidth(undefined);
    setOverEntryId(null);

    const { active, over } = event;
    const fromIndex = findEntryIndex(String(active.id));
    if (fromIndex < 0 || over?.id == null) return;

    const toIndex = findEntryIndex(String(over.id));
    if (toIndex < 0 || fromIndex === toIndex) return;
    reorderImages(fromIndex, toIndex);
  };

  const handleDragCancel = () => {
    setActiveEntry(null);
    setActiveSlotWidth(undefined);
    setOverEntryId(null);
  };

  function startUpload(
    file: File,
    index: number,
    previousEntry: PortfolioImageEntry | undefined,
  ) {
    const previewUrl = URL.createObjectURL(file);

    setEntries((prev) => {
      const next = [...prev];
      const optimistic: PortfolioImageEntry = {
        id: crypto.randomUUID(),
        url: previousEntry?.url ?? previewUrl,
        previewUrl,
        isUploading: true,
      };
      if (index >= next.length) {
        next.push(optimistic);
      } else {
        if (previousEntry) revokePreview(previousEntry);
        next[index] = optimistic;
      }
      return next.slice(0, MAX_IMAGES);
    });

    const uploadTask = (async () => {
      try {
        const publicUrl = await uploadPortfolioImage.mutateAsync(file);
        setEntries((prev) => {
          const next = [...prev];
          const current = next[index];
          if (!current || current.previewUrl !== previewUrl) return prev;
          revokePreview(current);
          next[index] = { ...current, url: publicUrl, previewUrl: undefined, isUploading: false };
          return next;
        });
      } catch (err) {
        URL.revokeObjectURL(previewUrl);
        setEntries((prev) => {
          const next = [...prev];
          const current = next[index];
          if (!current || current.previewUrl !== previewUrl) return prev;
          if (previousEntry) {
            next[index] = previousEntry;
          } else {
            next.splice(index, 1);
          }
          return next;
        });
        toast.error(
          err instanceof ApiError && err.code === "CONTENT_BLOCKED"
            ? t("contentBlocked")
            : err instanceof ApiError &&
                err.code === "CONTENT_MODERATION_UNAVAILABLE"
              ? t("contentModerationUnavailable")
              : err instanceof Error
                ? err.message
                : t("portfolioImageUploadError"),
        );
      }
    })();

    uploadTasksRef.current.add(uploadTask);
    void uploadTask.finally(() => {
      uploadTasksRef.current.delete(uploadTask);
    });
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    const index = pendingUploadIndex;
    setPendingUploadIndex(null);
    const shouldAllowMultiple = allowMultiSelect;
    setAllowMultiSelect(false);
    if (files.length === 0 || index == null) return;

    const availableSlots = Math.max(MAX_IMAGES - index, 0);
    const filesToUpload = shouldAllowMultiple ? files.slice(0, availableSlots) : files.slice(0, 1);

    if (shouldAllowMultiple && files.length > filesToUpload.length) {
      toast.info(t("portfolioMaxImagesError"));
    }

    if (filesToUpload.length === 0) {
      toast.info(t("portfolioMaxImagesError"));
      return;
    }

    filesToUpload.forEach((file, offset) => {
      const targetIndex = index + offset;
      const fileError = portfolioImageFileError(file);
      if (fileError === "invalidType") {
        toast.error(t("portfolioImageInvalidType"));
        return;
      }
      if (fileError === "tooLarge") {
        toast.error(t("portfolioImageTooLarge"));
        return;
      }
      const previousEntry = entriesRef.current[targetIndex];
      startUpload(file, targetIndex, previousEntry);
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (previewOnly) {
      toast.info(t("previewSaveNotice"));
      onOpenChange(false);
      return;
    }
    setIsSubmitting(true);
    try {
      await Promise.all([...uploadTasksRef.current]);
      await updateBusiness.mutateAsync({
        socialLinks: mergeSocialLinksWithPortfolio(
          business.socialLinks,
          entriesRef.current.map((entry) => entry.url),
        ),
      });
      onOpenChange(false);
    } catch {
      toast.error(t("saveError"));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      className="flex max-h-[90vh] min-h-0 flex-col overflow-hidden"
    >
      <DialogHeader className={dashboardDialogHeaderClass}>
        <DialogTitleRow>
          <DialogTitle>{t("sectionPortfolio")}</DialogTitle>
        </DialogTitleRow>
      </DialogHeader>
      <DialogDescription className={dashboardDialogMessageClass}>
        {t("portfolioDialogHint")}
      </DialogDescription>
      <div className={cn(dashboardDialogBodyScrollClass, dashboardDialogFormStackBottomClass)}>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          className="sr-only"
          disabled={isSaving}
          onChange={(e) => void handleFileChange(e)}
        />
        <DndContext
          sensors={sensors}
          collisionDetection={pointerFirstCollisionDetection}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDragEnd={handleDragEnd}
          onDragCancel={handleDragCancel}
        >
          <SortableContext
            items={entries.map((entry) => entry.id)}
            strategy={rectSortingStrategy}
          >
            <div className="grid grid-cols-3 gap-2 sm:gap-3">
            {entries.map((entry, index) => (
              <SortablePortfolioSlot
                key={entry.id}
                entry={entry}
                index={index}
                isSaving={isSaving}
                isDragActive={activeEntry != null}
                isDropTarget={overEntryId === entry.id}
                changeImageLabel={t("itemImageChange")}
                removeImageLabel={t("portfolioRemoveImage")}
                dragHandleLabel={tBusiness("catalogue.dragHandle")}
                sortable={sortable && !isSaving}
                onOpenFilePicker={openFilePicker}
                onRemoveImage={removeImage}
              />
            ))}
            {canAddMore ? (
              <button
                type="button"
                className={cn(
                  portfolioSlotClassName(false),
                  "block w-full p-0 transition-[opacity,background-color,border-color,box-shadow]",
                  !isSaving && "cursor-pointer hover:bg-muted/80",
                  isSaving && "cursor-not-allowed opacity-60",
                )}
                disabled={isSaving}
                onClick={() => openFilePicker(entries.length, { allowMultiple: true })}
                aria-label={
                  entries.length === 0 ? t("portfolioAttachImage") : t("portfolioAddImage")
                }
              >
                <span className="absolute inset-0 flex items-center justify-center">
                  <span
                    className={cn(dashboardDialogImageEmptyIconWrapClass, "size-10 sm:size-11")}
                  >
                  {entries.length === 0 ? (
                    <ImagePlus
                      className="size-5 text-neutral-700"
                      strokeWidth={2}
                      aria-hidden
                    />
                  ) : (
                    <Plus
                      className="size-5 text-neutral-700"
                      strokeWidth={2}
                      aria-hidden
                    />
                  )}
                </span>
                </span>
              </button>
            ) : null}
            </div>
          </SortableContext>

          <DragOverlay dropAnimation={null} modifiers={[snapCenterToCursor]}>
            {activeEntry ? (
              <PortfolioSlotOverlay
                entry={activeEntry}
                changeImageLabel={t("itemImageChange")}
                width={activeSlotWidth}
              />
            ) : null}
          </DragOverlay>
        </DndContext>
      </div>
      <DialogFooter
        className={cn(dashboardDialogFooterClass, dashboardDialogFooterActionsClass)}
      >
        <Button
          type="button"
          variant="outline"
          onClick={() => onOpenChange(false)}
          disabled={isSaving}
        >
          {t("cancel")}
        </Button>
        <Button
          type="submit"
          variant="gradient"
          disabled={isSaving}
        >
          {isSaving ? (
            <>
              <Loader2 className="mr-1.5 size-4 animate-spin" aria-hidden />
              {t("saving")}
            </>
          ) : (
            t("saveSection")
          )}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function DashboardPagePortfolioEditDialog({
  open,
  onOpenChange,
  initialImages,
  ...formProps
}: DashboardPagePortfolioEditDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={cn("sm:max-w-lg lg:max-w-xl rounded-xl", popupDialogContentClass)}>
        <DashboardPagePortfolioEditForm
          key={initialImages.join("\0")}
          onOpenChange={onOpenChange}
          initialImages={initialImages}
          {...formProps}
        />
      </DialogContent>
    </Dialog>
  );
}
