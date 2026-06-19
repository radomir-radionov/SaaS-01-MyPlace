"use client";

import { X } from "lucide-react";

import { Button } from "@/shared/components/ui/button";
import { cn } from "@/shared/lib/utils";

export type CatalogClearButtonProps = Readonly<{
  onClick: () => void;
  ariaLabel: string;
  label: string;
  alwaysShowLabel?: boolean;
  disabled?: boolean;
  className?: string;
}>;

export function CatalogClearButton({
  onClick,
  ariaLabel,
  disabled = false,
  className,
}: CatalogClearButtonProps) {
  return (
    <Button
      type="button"
      variant="outline"
      size="icon"
      className={cn(
        "size-9 shrink-0 rounded-full border-border bg-background shadow-xs",
        className,
      )}
      onClick={onClick}
      aria-label={ariaLabel}
      disabled={disabled}
    >
      <X className="size-4 shrink-0" aria-hidden />
    </Button>
  );
}
