"use client";

import { Package, Store } from "lucide-react";

import { cn } from "@/shared/lib/utils";

export type CatalogMediaPlaceholderVariant = "business" | "item";

export function CatalogMediaPlaceholder({
  variant = "business",
  className,
}: Readonly<{
  variant?: CatalogMediaPlaceholderVariant;
  className?: string;
}>) {
  const Icon = variant === "item" ? Package : Store;

  return (
    <div
      className={cn(
        "flex h-full w-full items-center justify-center bg-muted/45 text-muted-foreground",
        className,
      )}
      aria-hidden
    >
      <Icon className="size-14 opacity-55 sm:size-16" strokeWidth={1.35} />
    </div>
  );
}
