import * as React from "react";

import { DialogCloseButton } from "@/shared/components/ui/dialog";
import {
  popupDialogCloseButtonProminentClass,
  popupDialogImageCloseAnchorClass,
} from "@/shared/components/ui/popup-layout";
import { cn } from "@/shared/lib/utils";

type DialogImageCloseFrameProps = Readonly<{
  children: React.ReactNode;
  closeLabel: string;
  className?: string;
  style?: React.CSSProperties;
  /** Override anchor inset (default matches dialog header close: right-4 top-4). */
  insetClassName?: string;
  closeButtonClassName?: string;
}>;

/** Overlays the standard dialog close control on image/media (same btn + inset as DialogTitleRow). */
export function DialogImageCloseFrame({
  children,
  closeLabel,
  className,
  style,
  insetClassName,
  closeButtonClassName,
}: DialogImageCloseFrameProps) {
  return (
    <div
      className={cn(
        "relative block w-full min-w-0 max-w-full",
        className,
      )}
      style={style}
    >
      {children}
      <DialogCloseButton
        aria-label={closeLabel}
        className={cn(
          insetClassName ?? popupDialogImageCloseAnchorClass,
          popupDialogCloseButtonProminentClass,
          "focus-visible:ring-offset-0",
          closeButtonClassName,
        )}
      />
    </div>
  );
}
