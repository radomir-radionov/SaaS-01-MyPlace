"use client";

import { useMemo } from "react";
import { SegmentedControl } from "@/shared/components/segmented-control";
import { cn } from "@/shared/lib/utils";

export const CATALOG_TOOLBAR_BROWSE_KINDS = [
  "businesses",
  "services",
  "products",
] as const;

export type CatalogToolbarBrowseKind =
  (typeof CATALOG_TOOLBAR_BROWSE_KINDS)[number];

type CatalogBrowseKindToggleProps = Readonly<{
  value: CatalogToolbarBrowseKind;
  onChange: (value: CatalogToolbarBrowseKind) => void;
  labels: Record<CatalogToolbarBrowseKind, string>;
  ariaLabel: string;
  kindOptions: readonly CatalogToolbarBrowseKind[];
  className?: string;
}>;

export function CatalogBrowseKindToggle({
  value,
  onChange,
  labels,
  ariaLabel,
  kindOptions,
  className,
}: CatalogBrowseKindToggleProps) {
  const options = useMemo(
    () =>
      kindOptions.map((kind) => ({
        value: kind,
        label: labels[kind],
      })),
    [kindOptions, labels],
  );

  return (
    <SegmentedControl
      value={value}
      onChange={onChange}
      options={options}
      ariaLabel={ariaLabel}
      className={cn(className, "w-fit max-w-full")}
      size="md"
    />
  );
}
