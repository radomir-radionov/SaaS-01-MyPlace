"use client";

import { Heart, Search, Star } from "lucide-react";
import { cn } from "@/shared/lib/utils";

type AboutClientCatalogPreviewListing = Readonly<{
  name: string;
  category: string;
  rating: string;
  accentClass: string;
  favorited?: boolean;
}>;

export type AboutClientCatalogPreviewProps = Readonly<{
  caption: string;
  searchPlaceholder: string;
  tabPages: string;
  tabServices: string;
  tabProducts: string;
  listings: readonly AboutClientCatalogPreviewListing[];
}>;

function PreviewListingCard({
  listing,
}: Readonly<{ listing: AboutClientCatalogPreviewListing }>) {
  return (
    <div className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-lg border border-slate-200/90 bg-white shadow-sm ring-1 ring-slate-900/[0.03]">
      <div
        className={cn(
          "relative aspect-[5/4] w-full bg-gradient-to-br",
          listing.accentClass,
        )}
      >
        {listing.favorited ? (
          <span className="absolute right-1.5 top-1.5 flex size-5 items-center justify-center rounded-full bg-white/95 text-price shadow-sm">
            <Heart className="size-2.5 fill-current" aria-hidden />
          </span>
        ) : null}
      </div>
      <div className="space-y-0.5 px-2 py-1.5 sm:px-2.5 sm:py-2">
        <p className="truncate text-[10px] font-semibold text-slate-900 sm:text-[11px]">
          {listing.name}
        </p>
        <p className="truncate text-[9px] text-slate-500 sm:text-[10px]">
          {listing.category}
        </p>
        <div className="flex items-center gap-0.5 text-[9px] text-slate-500 sm:text-[10px]">
          <Star className="size-2.5 fill-amber-400 text-amber-400" aria-hidden />
          <span>{listing.rating}</span>
        </div>
      </div>
    </div>
  );
}

/** Decorative home-search preview for the buyer /about hero. */
export function AboutClientCatalogPreview({
  caption,
  searchPlaceholder,
  tabPages,
  tabServices,
  tabProducts,
  listings,
}: AboutClientCatalogPreviewProps) {
  return (
    <div
      className="relative z-10 w-full rounded-2xl border border-slate-200/80 bg-white p-2 shadow-[0_20px_50px_-12px_hsl(310_85%_43%/0.18)] sm:rounded-[24px] sm:p-3"
      aria-hidden
    >
      <div className="overflow-hidden rounded-xl ring-1 ring-inset ring-slate-900/[0.05] sm:rounded-[18px]">
        <div className="flex items-center gap-1.5 border-b border-slate-200/80 bg-slate-50/90 px-3 py-2 sm:gap-2 sm:px-4 sm:py-2.5">
          <span className="size-2 rounded-full bg-red-400/90 sm:size-2.5" />
          <span className="size-2 rounded-full bg-amber-400/90 sm:size-2.5" />
          <span className="size-2 rounded-full bg-emerald-400/90 sm:size-2.5" />
          <span className="ml-1.5 truncate text-[10px] font-medium text-slate-400 sm:ml-2 sm:text-xs">
            {caption}
          </span>
        </div>

        <div className="space-y-2.5 bg-gradient-to-b from-white via-white to-price/[0.04] p-3 sm:space-y-3 sm:p-4">
          <div className="flex items-center gap-2 rounded-full border border-slate-200/90 bg-white px-3 py-2 shadow-sm">
            <Search className="size-3.5 shrink-0 text-slate-400 sm:size-4" aria-hidden />
            <span className="truncate text-[11px] text-slate-400 sm:text-xs">
              {searchPlaceholder}
            </span>
          </div>

          <div className="flex gap-1 rounded-full bg-slate-100/90 p-0.5">
            <span className="flex-1 rounded-full bg-white px-2 py-1 text-center text-[9px] font-semibold text-slate-900 shadow-sm sm:text-[10px]">
              {tabPages}
            </span>
            <span className="flex-1 px-2 py-1 text-center text-[9px] font-medium text-slate-500 sm:text-[10px]">
              {tabServices}
            </span>
            <span className="flex-1 px-2 py-1 text-center text-[9px] font-medium text-slate-500 sm:text-[10px]">
              {tabProducts}
            </span>
          </div>

          <div className="flex gap-2">
            {listings.map((listing) => (
              <PreviewListingCard key={listing.name} listing={listing} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
