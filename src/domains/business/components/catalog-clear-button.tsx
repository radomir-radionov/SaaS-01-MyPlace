"use client";

import { X } from "lucide-react";

import { Button } from "@/shared/components/ui/button";
import { cn } from "@/shared/lib/utils";

export type CatalogClearButtonProps = Readonly<{
  onClick: () => void;
  ariaLabel: string;
  label: string;
  alwaysShowLabel?: boolean;
  className?: string;
}>;

export function CatalogClearButton({
  onClick,
  ariaLabel,
  label,
  alwaysShowLabel = false,
  className,
}: CatalogClearButtonProps) {
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      className={cn(
        "h-9 shrink-0 gap-1.5 rounded-full border-border bg-background px-2.5 shadow-xs sm:px-3",
        className,
      )}
      onClick={onClick}
      aria-label={ariaLabel}
    >
      <X className="size-4 shrink-0" aria-hidden />
      <span className={cn(!alwaysShowLabel && "hidden sm:inline")}>{label}</span>
    </Button>
  );
}
