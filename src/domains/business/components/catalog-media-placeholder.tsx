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
        className={cn("size-10 opacity-55 sm:size-11", iconClassName)}
        strokeWidth={1.35}
      />
    </div>
  );
}
