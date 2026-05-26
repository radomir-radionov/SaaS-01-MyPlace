/** Tall seller modals — scroll on content; avoid nested overflow wrappers that clip focus rings. */
export const dashboardDialogContentScrollClass =
  "max-h-[90vh] overflow-y-auto overscroll-contain";

/** Form field stack inside seller workspace modals. */
export const dashboardDialogFormStackClass = "grid gap-3 py-4";

/** Primary actions in seller workspace modals — black, white, and gray only. */
export const dashboardDialogPrimaryButtonClass =
  "border-neutral-900 bg-neutral-900 text-white shadow-none hover:bg-neutral-800 hover:text-white focus-visible:ring-neutral-400";

/** Small overlay control on portfolio thumbnails — red delete affordance. */
export const dashboardDialogPortfolioRemoveButtonClass =
  "absolute top-2 right-2 flex size-9 items-center justify-center rounded-full bg-white/95 text-destructive shadow-md transition-shadow hover:bg-white hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-300 focus-visible:ring-offset-1 disabled:pointer-events-none disabled:opacity-50";

/** Empty image slot — icon stays visible on muted dialog backgrounds. */
export const dashboardDialogImageEmptyIconWrapClass =
  "flex items-center justify-center rounded-full border border-neutral-300 bg-white shadow-sm";

/** Hover overlay on filled image slots — opaque scrim, icon only (no label text). */
export const dashboardDialogImageHoverOverlayClass =
  "absolute inset-0 z-10 flex items-center justify-center bg-neutral-900/75 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100";
