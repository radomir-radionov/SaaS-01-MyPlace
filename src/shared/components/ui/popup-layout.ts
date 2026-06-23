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
