/** Tall seller modals — scroll on content; avoid nested overflow wrappers that clip focus rings. */
export const dashboardDialogContentScrollClass =
  "max-h-[90vh] overflow-y-auto overscroll-contain";

/** Shared horizontal inset (16px) for seller modal header, body, and footer. */
export const dashboardDialogInsetXClass = "px-4";

/** Seller modal header — pairs with zero-padding DialogContent shells. */
export const dashboardDialogHeaderClass =
  "shrink-0 px-4 pb-4 pt-4";

/** Scrollable body inside seller modals. */
export const dashboardDialogBodyScrollClass =
  "min-h-0 flex-1 overflow-y-auto overscroll-contain";

/** Bottom breathing room after the last field in a scrollable modal body. */
export const dashboardDialogFormStackBottomClass = "pb-4";

/** Seller modal action bar — full-width border with 16px inset. */
export const dashboardDialogFooterClass =
  "shrink-0 gap-2 border-t bg-background px-4 pb-4 pt-4 sm:gap-0";

/** Form field stack inside seller workspace modals. */
export const dashboardDialogFormStackClass = "grid gap-3 py-4";

/** Price input in seller modals — neutral black (not catalogue gradient). */
export const dashboardDialogPriceInputClassName =
  "text-sm font-semibold tabular-nums text-neutral-900";

/** Drop target while reordering sortable thumbnails/cards — brand ring on hovered slot. */
export const dashboardDialogSortableDropTargetClass =
  "z-10 border-[hsl(var(--logo-from))] bg-[hsl(var(--logo-from)/0.1)] ring-2 ring-[hsl(var(--logo-from)/0.55)] ring-offset-2 ring-offset-background";

/** Small overlay control on portfolio thumbnails — red delete affordance. */
export const dashboardDialogPortfolioRemoveButtonClass =
  "absolute top-2 right-2 z-20 flex size-9 items-center justify-center rounded-full bg-white/95 text-destructive opacity-0 shadow-md transition-[opacity,box-shadow] hover:bg-white hover:shadow-lg focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-300 focus-visible:ring-offset-1 group-hover:opacity-100 group-focus-within:opacity-100 max-sm:opacity-100 disabled:pointer-events-none disabled:opacity-50";

/** Empty image slot — icon stays visible on muted dialog backgrounds. */
export const dashboardDialogImageEmptyIconWrapClass =
  "flex items-center justify-center rounded-full border border-neutral-300 bg-white shadow-sm";

/** Hover overlay on filled image slots — opaque scrim, icon only (no label text). */
export const dashboardDialogImageHoverOverlayClass =
  "absolute inset-0 z-10 flex items-center justify-center bg-neutral-900/75 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100";

/** Drag handle on catalog item secondary thumbnails — visible on hover. */
export const dashboardDialogCatalogImageDragHandleClass =
  "absolute left-1 top-1 z-20 flex size-7 cursor-grab items-center justify-center rounded-full bg-white/95 text-neutral-900 opacity-0 shadow-sm transition-opacity hover:bg-white active:cursor-grabbing focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-300 focus-visible:ring-offset-1 group-hover:opacity-100 group-focus-within:opacity-100 max-sm:opacity-100 disabled:pointer-events-none disabled:opacity-50";

/** Remove control on catalog item secondary thumbnails — visible on hover. */
export const dashboardDialogCatalogImageRemoveButtonClass =
  "absolute right-1 top-1 z-20 flex h-6 w-6 items-center justify-center rounded-full border border-border bg-background text-neutral-900 opacity-0 shadow-sm transition-opacity hover:bg-muted/60 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-300 focus-visible:ring-offset-1 group-hover:opacity-100 group-focus-within:opacity-100 max-sm:opacity-100 disabled:pointer-events-none disabled:opacity-50";
