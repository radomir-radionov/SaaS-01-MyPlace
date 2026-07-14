import type { DemoCatalogItem } from "@/domains/business/demo-catalog-types";
import type { DemoMediaConfig } from "@/domains/business/demo-catalog-types";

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

export function applyDemoServiceImage<T extends DemoCatalogItem>(
  media: DemoMediaConfig | null | undefined,
  item: T,
): T {
  if (!media || item.image) return item;
  const image = serviceImageForCategory(media, item.category);
  return { ...item, image, images: item.images?.length ? item.images : [image] };
}

export function applyDemoProductImage<T extends DemoCatalogItem>(
  media: DemoMediaConfig | null | undefined,
  item: T,
): T {
  if (!media || item.image) return item;
  const image = productImageForCategory(media, item.category);
  return { ...item, image, images: item.images?.length ? item.images : [image] };
}
