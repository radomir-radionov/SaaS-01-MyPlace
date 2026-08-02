import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { cn } from "@/shared/lib/utils";
import { popupDialogCloseButtonClass } from "@/shared/components/ui/popup-layout";

const Dialog = DialogPrimitive.Root;
const DialogTrigger = DialogPrimitive.Trigger;
const DialogPortal = DialogPrimitive.Portal;
const DialogClose = DialogPrimitive.Close;

function focusFirstDialogField(container: HTMLElement) {
  const autofocusEl = container.querySelector<HTMLElement>("[autofocus]");
  if (autofocusEl) {
    autofocusEl.focus();
    return;
  }

  const firstField = container.querySelector<HTMLElement>(
    "input:not([type='hidden']):not([disabled]):not([readonly]), textarea:not([disabled]), select:not([disabled])",
  );
  firstField?.focus();
}

/** Matches portaled SearchableSelect / MultiSearchableSelect listboxes. */
function isPortaledSelectNode(node: EventTarget | null | undefined): boolean {
  if (!(node instanceof Element)) return false;
  return (
    node.closest("[data-searchable-select-list]") != null ||
    node.closest("[data-catalog-filter-floating]") != null
  );
}

function preventDismissOnPortaledSelect(event: {
  preventDefault: () => void;
  target: EventTarget | null;
  detail?: { originalEvent?: Event };
}) {
  const original = event.detail?.originalEvent;
  const path =
    original && typeof original.composedPath === "function"
      ? original.composedPath()
      : [];
  const candidates: Array<EventTarget | null | undefined> = [
    event.target,
    original?.target,
    ...path,
  ];
  if (candidates.some((node) => isPortaledSelectNode(node))) {
    event.preventDefault();
  }
}

const DialogOverlay = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Overlay>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Overlay>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Overlay
    ref={ref}
    className={cn(
      "fixed inset-0 z-50 bg-black/80 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
      className
    )}
    {...props}
  />
));
DialogOverlay.displayName = DialogPrimitive.Overlay.displayName;

const DialogContent = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content> & {
    overlayClassName?: string;
  }
>(
  (
    {
      className,
      children,
      overlayClassName,
      onOpenAutoFocus,
      onPointerDownOutside,
      onInteractOutside,
      onFocusOutside,
      ...props
    },
    ref,
  ) => (
    <DialogPortal>
      <DialogOverlay className={overlayClassName} />
      <DialogPrimitive.Content
        ref={ref}
        aria-describedby={undefined}
        className={cn(
          "fixed left-[50%] top-[50%] z-50 grid w-[calc(100vw-1rem)] max-w-lg translate-x-[-50%] translate-y-[-50%] gap-0 overflow-hidden rounded-lg border bg-background p-0 shadow-lg duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 sm:w-full",
          className,
        )}
        onOpenAutoFocus={(event) => {
          onOpenAutoFocus?.(event);
          if (event.defaultPrevented) return;

          event.preventDefault();
          if (event.currentTarget instanceof HTMLElement) {
            focusFirstDialogField(event.currentTarget);
          }
        }}
        onPointerDownOutside={(event) => {
          preventDismissOnPortaledSelect(event);
          onPointerDownOutside?.(event);
        }}
        onInteractOutside={(event) => {
          preventDismissOnPortaledSelect(event);
          onInteractOutside?.(event);
        }}
        onFocusOutside={(event) => {
          preventDismissOnPortaledSelect(event);
          onFocusOutside?.(event);
        }}
        {...props}
      >
        {children}
      </DialogPrimitive.Content>
    </DialogPortal>
  ),
);
DialogContent.displayName = DialogPrimitive.Content.displayName;

const DialogHeader = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn("shrink-0 text-left", className)} {...props} />
);

const DialogFooter = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn("flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2", className)}
    {...props}
  />
);

const DialogTitle = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>
>(({ className, id: _ignoredId, ...props }, ref) => (
  <DialogPrimitive.Title
    ref={ref}
    className={cn("truncate text-lg font-semibold leading-none tracking-tight", className)}
    {...props}
  />
));
DialogTitle.displayName = DialogPrimitive.Title.displayName;

const DialogDescription = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>
>(({ className, id: _ignoredId, ...props }, ref) => (
  <DialogPrimitive.Description
    ref={ref}
    className={cn("text-sm text-muted-foreground", className)}
    {...props}
  />
));
DialogDescription.displayName = DialogPrimitive.Description.displayName;

type DialogCloseButtonProps = React.ComponentPropsWithoutRef<typeof DialogPrimitive.Close>;

const DialogCloseButton = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Close>,
  DialogCloseButtonProps
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Close
    ref={ref}
    className={cn(popupDialogCloseButtonClass, className)}
    {...props}
  >
    <X className="size-4" strokeWidth={2} aria-hidden />
    <span className="sr-only">Close</span>
  </DialogPrimitive.Close>
));
DialogCloseButton.displayName = "DialogCloseButton";

type DialogTitleRowProps = React.HTMLAttributes<HTMLDivElement> & {
  showClose?: boolean;
};

function DialogTitleRow({
  className,
  children,
  showClose = true,
  ...props
}: DialogTitleRowProps) {
  return (
    <div
      className={cn("flex items-center justify-between gap-3", className)}
      {...props}
    >
      <div className="min-w-0 flex-1">{children}</div>
      {showClose ? (
        <DialogCloseButton className="focus-visible:ring-offset-0" />
      ) : null}
    </div>
  );
}

export {
  Dialog,
  DialogPortal,
  DialogOverlay,
  DialogTrigger,
  DialogClose,
  DialogCloseButton,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogTitleRow,
  DialogDescription,
};
