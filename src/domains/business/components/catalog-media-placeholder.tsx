"use client";

import {
  ClipboardList,
  Images,
  Package,
  Store,
  type LucideIcon,
} from "lucide-react";

import { cn } from "@/shared/lib/utils";

export type CatalogMediaPlaceholderVariant =
  | "business"
  | "service"
  | "product"
  | "gallery"
  /** @deprecated Use `"product"` */
  | "item";

const PLACEHOLDER_ICONS: Record<
  CatalogMediaPlaceholderVariant,
  LucideIcon
> = {
  business: Store,
  service: ClipboardList,
  product: Package,
  gallery: Images,
  item: Package,
};

export function CatalogMediaPlaceholder({
  variant = "business",
  className,
  iconClassName,
  emphasis = "default",
}: Readonly<{
  variant?: CatalogMediaPlaceholderVariant;
  className?: string;
  iconClassName?: string;
  /** Raised chip behind the icon — clearer on catalogue cards and upload slots. */
  emphasis?: "default" | "raised";
}>) {
  const Icon = PLACEHOLDER_ICONS[variant];

  if (emphasis === "raised") {
    return (
      <div
        className={cn(
          "flex h-full w-full items-center justify-center bg-muted/50",
          className,
        )}
        aria-hidden
      >
        <span className="flex size-14 items-center justify-center rounded-full border border-border/70 bg-background/95 shadow-[0_2px_10px_hsl(0_0%_0%/0.12)] sm:size-16">
          <Icon
            className={cn("size-7 text-foreground/75 sm:size-8", iconClassName)}
            strokeWidth={1.65}
          />
        </span>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "flex h-full w-full items-center justify-center bg-muted/45 text-muted-foreground",
        className,
      )}
      aria-hidden
    >
      <Icon
        className={cn("size-10 opacity-55 sm:size-11", iconClassName)}
        strokeWidth={1.35}
      />
    </div>
  );
}
