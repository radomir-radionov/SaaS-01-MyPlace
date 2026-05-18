"use client";

import { useState } from "react";
import { ChevronRight } from "lucide-react";
import { motion } from "framer-motion";
import { useTranslations } from "next-intl";
import { CatalogueItemRating } from "@/domains/business/components/catalogue-item-rating";
import type { CatalogueItem } from "@/domains/business/components/business-catalogue-utils";

export type BusinessCatalogueItemCardProps = {
  entry: CatalogueItem;
  onSelect: (entry: CatalogueItem) => void;
};

export function BusinessCatalogueItemCard({
  entry,
  onSelect,
}: BusinessCatalogueItemCardProps) {
  const t = useTranslations("business");
  const { item } = entry;
  const isService = entry.kind === "service";
  const ctaLabel = isService ? t("catalogue.book") : t("catalogue.purchase");
  const [imageFailed, setImageFailed] = useState(false);
  const showImage = Boolean(item.image) && !imageFailed;

  return (
    <motion.div
      whileHover={{ y: -2 }}
      role="button"
      tabIndex={0}
      onClick={() => onSelect(entry)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect(entry);
        }
      }}
      className="business-card group flex h-full cursor-pointer items-stretch gap-5 p-4 transition-colors hover:border-brand-accent"
    >
      <div className="h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-brand-border bg-neutral-100">
        {showImage && item.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={item.image}
            alt=""
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover transition-transform group-hover:scale-105"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <span className="flex h-full items-center justify-center px-2 text-center text-[10px] font-medium text-brand-muted">
            {t("noPhotoYet")}
          </span>
        )}
      </div>
      <div className="flex min-h-0 flex-1 flex-col py-1">
        <div className="mb-2 flex items-start justify-between gap-3">
          <h4 className="text-lg font-bold tracking-tight transition-colors group-hover:text-brand-accent">
            {item.name}
          </h4>
          <span className="shrink-0 font-bold text-brand-accent">${item.price}</span>
        </div>
        <p className="mb-2 line-clamp-2 flex-1 text-sm leading-relaxed text-brand-muted">
          {item.description}
        </p>
        <CatalogueItemRating
          averageRating={item.averageRating}
          reviewCount={item.reviewCount}
          className="mb-3"
        />
        <div className="mt-auto flex justify-end">
          <span className="flex items-center gap-1 text-[10px] font-black uppercase tracking-widest text-brand-primary transition-all group-hover:gap-2">
            {ctaLabel}
            <ChevronRight className="h-4 w-4" />
          </span>
        </div>
      </div>
    </motion.div>
  );
}
