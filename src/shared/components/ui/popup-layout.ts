/** Zero-padding shell — section wrappers own inset. */
export const popupDialogContentClass = "gap-0 overflow-hidden p-0";

/** Header section inset (title row). */
export const popupDialogHeaderClass = "shrink-0 space-y-2 px-4 pb-2 pt-4";

/** Body copy under the title (confirm / delete modals). */
export const popupDialogMessageClass =
  "px-4 pb-4 pt-2 text-sm leading-relaxed text-muted-foreground";

/** Scrollable body with horizontal inset. */
export const popupDialogBodyClass =
  "min-h-0 flex-1 overflow-y-auto overscroll-contain px-4";

/** Action bar with full-width border. */
export const popupDialogFooterClass =
  "shrink-0 gap-2 border-t bg-background px-4 py-3";

/** Keeps confirm footers compact (row layout, not stacked reverse). */
export const popupDialogFooterActionsClass =
  "flex flex-row flex-wrap justify-end sm:space-x-2";

/** Form field stack — no section padding (wrapper provides inset). */
export const popupDialogFormStackClass = "grid gap-3";

/** Bottom breathing room after the last field in a scrollable modal body. */
export const popupDialogFormStackBottomClass = "pb-4";

/** Tall modals — scroll on content; avoid nested overflow wrappers that clip focus rings. */
export const popupDialogContentScrollClass =
  "max-h-[90vh] overflow-y-auto overscroll-contain";

/** Dialog/sheet close control — single-pixel border only (no stacked ring/shadow). */
export const popupDialogCloseButtonClass =
  "inline-flex size-7 shrink-0 items-center justify-center rounded-full border border-transparent bg-transparent text-foreground shadow-none transition-colors duration-200 hover:border-border hover:bg-muted/60 focus-visible:outline-none focus-visible:border-border focus-visible:bg-muted/60 focus-visible:ring-0 disabled:pointer-events-none disabled:opacity-50";

/** Image overlay close — white chip on media; hover darkens fill, same crisp border. */
export const popupDialogCloseButtonProminentClass =
  "border-border bg-background shadow-none hover:border-border hover:bg-muted";

/** Top-right overlay on image/media — same inset as popupDialogHeaderClass (px-4 pt-4). */
export const popupDialogImageCloseAnchorClass =
  "pointer-events-auto absolute right-4 top-4 z-30";
