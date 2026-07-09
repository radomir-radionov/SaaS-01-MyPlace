'use client';

import type React from "react";
import { CircleAlert, CircleCheck, TriangleAlert, X } from "lucide-react";
import { Toaster as Sonner } from "sonner";

type ToasterProps = React.ComponentProps<typeof Sonner>;

const toasterStyle = {
  "--toast-close-button-start": "unset",
  "--toast-close-button-end": "0",
  "--toast-close-button-transform": "translate(35%, -35%)",
} as React.CSSProperties;

const Toaster = ({ style, ...props }: ToasterProps) => (
  <Sonner
    closeButton
    className="toaster group"
    style={{ ...toasterStyle, ...style }}
    icons={{
      success: (
        <CircleCheck className="h-5 w-5 text-emerald-600" aria-hidden />
      ),
      error: <CircleAlert className="h-5 w-5 text-destructive" aria-hidden />,
      warning: (
        <TriangleAlert className="h-5 w-5 text-amber-500" aria-hidden />
      ),
      close: <X className="h-3.5 w-3.5" />,
    }}
    toastOptions={{
      classNames: {
        toast:
          "group toast group-[.toaster]:bg-background group-[.toaster]:text-foreground group-[.toaster]:border-border group-[.toaster]:shadow-lg",
        description: "group-[.toast]:text-muted-foreground",
        closeButton:
          "group-[.toast]:bg-background group-[.toast]:text-muted-foreground group-[.toast]:border-border group-[.toast]:hover:bg-muted group-[.toast]:hover:text-foreground",
        actionButton:
          "group-[.toast]:bg-primary group-[.toast]:text-primary-foreground",
        cancelButton:
          "group-[.toast]:bg-muted group-[.toast]:text-muted-foreground",
      },
    }}
    {...props}
  />
);

export { Toaster };

