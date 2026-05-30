"use client";

import { useId } from "react";
import { cn } from "@/shared/lib/utils";

/**
 * Smooth scalloped edges on all four sides (logo doorway motif) via clip-path —
 * page background shows through the curves.
 */
const HERO_CLIP_PATH = [
  "M 0.048 0.04",
  "C 0.062 0.014 0.108 0.078 0.178 0.028",
  "C 0.248 0.082 0.318 0.016 0.388 0.042",
  "C 0.458 0.086 0.528 0.018 0.598 0.04",
  "C 0.668 0.084 0.738 0.016 0.808 0.038",
  "C 0.878 0.08 0.948 0.018 0.952 0.04",
  "C 0.986 0.062 0.922 0.108 0.972 0.178",
  "C 0.984 0.248 0.916 0.318 0.958 0.388",
  "C 0.982 0.458 0.914 0.528 0.96 0.598",
  "C 0.984 0.668 0.916 0.738 0.962 0.808",
  "C 0.982 0.878 0.918 0.948 0.962 0.962",
  "C 0.948 0.986 0.878 0.92 0.808 0.962",
  "C 0.738 0.984 0.668 0.916 0.598 0.96",
  "C 0.528 0.982 0.458 0.914 0.388 0.958",
  "C 0.318 0.984 0.248 0.918 0.178 0.972",
  "C 0.108 0.922 0.062 0.986 0.048 0.962",
  "C 0.014 0.948 0.078 0.878 0.028 0.808",
  "C 0.082 0.738 0.016 0.668 0.042 0.598",
  "C 0.086 0.528 0.018 0.458 0.04 0.388",
  "C 0.084 0.318 0.016 0.248 0.038 0.178",
  "C 0.08 0.108 0.018 0.062 0.048 0.04",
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
