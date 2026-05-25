"use client";

import { ClipboardList, Package, Store, type LucideIcon } from "lucide-react";

import { cn } from "@/shared/lib/utils";

export type CatalogMediaPlaceholderVariant =
  | "business"
  | "service"
  | "product"
  /** @deprecated Use `"product"` */
  | "item";

const PLACEHOLDER_ICONS: Record<
  CatalogMediaPlaceholderVariant,
  LucideIcon
> = {
  business: Store,
  service: ClipboardList,
  product: Package,
  item: Package,
};

export function CatalogMediaPlaceholder({
  variant = "business",
  className,
  iconClassName,
}: Readonly<{
  variant?: CatalogMediaPlaceholderVariant;
  className?: string;
  iconClassName?: string;
}>) {
  const Icon = PLACEHOLDER_ICONS[variant];

  return (
    <div
      className={cn(
        "flex h-full w-full items-center justify-center bg-muted/45 text-muted-foreground",
        className,
      )}
      aria-hidden
    >
      <Icon
        className={cn("size-14 opacity-55 sm:size-16", iconClassName)}
        strokeWidth={1.35}
      />
    </div>
  );
}
