"use client";

import { useId } from "react";
import { cn } from "@/shared/lib/utils";

/**
 * Smooth scalloped left/right edges (logo doorway motif) via clip-path —
 * page background shows through the curves instead of stacked white blocks.
 */
const HERO_CLIP_PATH = [
  "M 0.048 0",
  "C 0.014 0.062 0.078 0.108 0.028 0.178",
  "C 0.082 0.248 0.016 0.318 0.042 0.388",
  "C 0.086 0.458 0.018 0.528 0.04 0.598",
  "C 0.084 0.668 0.016 0.738 0.038 0.808",
  "C 0.08 0.878 0.018 0.948 0 1",
  "L 1 1",
  "C 0.982 0.948 0.92 0.878 0.962 0.808",
  "C 0.984 0.738 0.916 0.668 0.96 0.598",
  "C 0.982 0.528 0.914 0.458 0.958 0.388",
  "C 0.984 0.318 0.918 0.248 0.972 0.178",
  "C 0.922 0.108 0.986 0.062 0.952 0",
  "Z",
].join(" ");

export function CatalogHeroGnawEdges({ className }: Readonly<{ className?: string }>) {
  const clipId = useId();

  return (
    <>
      <svg aria-hidden className="absolute size-0 overflow-hidden" width={0} height={0}>
        <defs>
          <clipPath id={clipId} clipPathUnits="objectBoundingBox">
            <path d={HERO_CLIP_PATH} />
          </clipPath>
        </defs>
      </svg>
      <div
        className={cn(
          "brand-logo-gradient pointer-events-none absolute inset-0",
          className,
        )}
        style={{
          clipPath: `url(#${clipId})`,
          WebkitClipPath: `url(#${clipId})`,
        }}
        aria-hidden
      />
    </>
  );
}
