import type { DemoCatalogItem } from "@/domains/business/demo-catalog-types";
import type { DemoMediaConfig } from "@/domains/business/demo-catalog-types";
import { getDemoMedia } from "@/domains/business/demo-pages";

function serviceImageForCategory(
  media: DemoMediaConfig,
  category: string | null | undefined,
): string {
  const key = category?.trim() ?? "";
  const images = media.serviceCategoryImages;
  const fallback = Object.values(images)[0];
  return (key && images[key]) || fallback || media.banner;
}

function productImageForCategory(
  media: DemoMediaConfig,
  category: string | null | undefined,
): string {
  const key = category?.trim() ?? "";
  const images = media.productCategoryImages;
  const fallback = Object.values(images)[0];
  return (key && images[key]) || fallback || media.banner;
}

function normalizeDemoCatalogImages(item: DemoCatalogItem): string[] {
  const fromImages = (item.images ?? [])
    .map((value) => value.trim())
    .filter(Boolean);
  const primary = item.image?.trim();
  if (fromImages.length > 0) return fromImages.slice(0, 6);
  return primary ? [primary] : [];
}

function withDemoCatalogImage<T extends DemoCatalogItem>(
  media: DemoMediaConfig | null | undefined,
  item: T,
  categoryImage: (media: DemoMediaConfig, category: string | null | undefined) => string,
): T {
  if (!media) return item;

  const existingImages = normalizeDemoCatalogImages(item);
  if (existingImages.length > 0) {
    return {
      ...item,
      image: existingImages[0] ?? null,
      images: existingImages,
    };
  }

  const image = categoryImage(media, item.category);
  return { ...item, image, images: [image] };
}

export function applyDemoServiceImage<T extends DemoCatalogItem>(
  media: DemoMediaConfig | null | undefined,
  item: T,
): T {
  return withDemoCatalogImage(media, item, serviceImageForCategory);
}

export function applyDemoProductImage<T extends DemoCatalogItem>(
  media: DemoMediaConfig | null | undefined,
  item: T,
): T {
  return withDemoCatalogImage(media, item, productImageForCategory);
}

export function applyDemoServiceImageForSlug<T extends DemoCatalogItem>(
  slug: string | undefined,
  item: T,
): T {
  return applyDemoServiceImage(getDemoMedia(slug ?? ""), item);
}

export function applyDemoProductImageForSlug<T extends DemoCatalogItem>(
  slug: string | undefined,
  item: T,
): T {
  return applyDemoProductImage(getDemoMedia(slug ?? ""), item);
}
