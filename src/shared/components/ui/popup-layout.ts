/** Zero-padding shell — section wrappers own inset. */
export const popupDialogContentClass = "gap-0 overflow-hidden p-0";

/** Header section inset. */
export const popupDialogHeaderClass = "shrink-0 px-4 pb-4 pt-4";

/** Scrollable body with horizontal inset. */
export const popupDialogBodyClass =
  "min-h-0 flex-1 overflow-y-auto overscroll-contain px-4";

/** Action bar with full-width border. */
export const popupDialogFooterClass =
  "shrink-0 gap-2 border-t bg-background px-4 pb-4 pt-4 sm:gap-0";

/** Form field stack — no section padding (wrapper provides inset). */
export const popupDialogFormStackClass = "grid gap-3";

/** Bottom breathing room after the last field in a scrollable modal body. */
export const popupDialogFormStackBottomClass = "pb-4";

/** Tall modals — scroll on content; avoid nested overflow wrappers that clip focus rings. */
export const popupDialogContentScrollClass =
  "max-h-[90vh] overflow-y-auto overscroll-contain";

/** Dialog/sheet close control — matches requests list remove icon affordance. */
export const popupDialogCloseButtonClass =
  "inline-flex size-7 shrink-0 items-center justify-center rounded-full border border-transparent bg-transparent text-foreground shadow-none transition-all duration-200 hover:border-border hover:bg-background hover:text-foreground hover:shadow-sm hover:ring-1 hover:ring-border/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50";

/** Image overlay close — resting: white chip; hover: muted grey chip (portfolio controls). */
export const popupDialogCloseButtonProminentClass =
  "border-border bg-background shadow-sm ring-1 ring-border/60 hover:border-border hover:bg-muted hover:text-foreground hover:shadow-sm hover:ring-0";

/** Top-right overlay on image/media — same inset as popupDialogHeaderClass (px-4 pt-4). */
export const popupDialogImageCloseAnchorClass =
  "pointer-events-auto absolute right-4 top-4 z-30";
