export {
  popupDialogBodyClass as dashboardDialogBodyScrollClass,
  popupDialogContentScrollClass as dashboardDialogContentScrollClass,
  popupDialogFooterClass as dashboardDialogFooterClass,
  popupDialogFooterActionsClass as dashboardDialogFooterActionsClass,
  popupDialogFormStackBottomClass as dashboardDialogFormStackBottomClass,
  popupDialogFormStackClass as dashboardDialogFormStackClass,
  popupDialogHeaderClass as dashboardDialogHeaderClass,
  popupDialogMessageClass as dashboardDialogMessageClass,
} from "@/shared/components/ui/popup-layout";

/** @deprecated Use popupDialogBodyClass — horizontal inset is included. */
export const dashboardDialogInsetXClass = "px-4";

/** Price input in seller modals — neutral black (not catalogue gradient). */
export const dashboardDialogPriceInputClassName =
  "text-sm font-semibold tabular-nums text-foreground";

/** Drop target while reordering sortable thumbnails/cards — brand ring on hovered slot. */
export const dashboardDialogSortableDropTargetClass =
  "z-10 border-[hsl(var(--logo-from))] bg-[hsl(var(--logo-from)/0.1)] ring-2 ring-[hsl(var(--logo-from)/0.55)] ring-offset-2 ring-offset-background";

/** Small overlay control on portfolio thumbnails — red delete affordance (matches drag handle size). */
export const dashboardDialogPortfolioRemoveButtonClass =
  "absolute right-1 top-1 z-20 flex size-7 items-center justify-center rounded-full bg-background/95 text-destructive opacity-0 shadow-sm transition-opacity hover:bg-background focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 group-hover:opacity-100 group-focus-within:opacity-100 max-sm:opacity-100 disabled:pointer-events-none disabled:opacity-50";

/** Empty image slot — icon stays visible on muted dialog backgrounds. */
export const dashboardDialogImageEmptyIconWrapClass =
  "flex items-center justify-center rounded-full border border-border bg-background shadow-sm";

/** Hover overlay on filled image slots — opaque scrim, icon only (no label text). */
export const dashboardDialogImageHoverOverlayClass =
  "absolute inset-0 z-10 flex items-center justify-center bg-foreground/75 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100";

/** Drag handle on catalog item secondary thumbnails — visible on hover. */
export const dashboardDialogCatalogImageDragHandleClass =
  "absolute left-1 top-1 z-20 flex size-7 touch-none cursor-grab items-center justify-center rounded-full bg-background/95 text-foreground opacity-0 shadow-sm transition-opacity hover:bg-background active:cursor-grabbing focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 group-hover:opacity-100 group-focus-within:opacity-100 max-sm:opacity-100 disabled:pointer-events-none disabled:opacity-50";

/** Remove control on catalog item thumbnails — visible on hover (always on small screens). */
export const dashboardDialogCatalogImageRemoveButtonClass =
  "absolute right-1 top-1 z-20 flex size-7 items-center justify-center rounded-full bg-background/95 text-destructive opacity-0 shadow-sm transition-opacity hover:bg-background focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 group-hover:opacity-100 group-focus-within:opacity-100 max-sm:opacity-100 disabled:pointer-events-none disabled:opacity-50";
