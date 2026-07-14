import {
  getDemoBusinessSeed,
  isSharedDemoPageSlug,
} from "@/domains/business/demo-pages";

type BusinessNameSource = Readonly<{
  name: string;
  slug: string;
}>;

export function isSharedDemoBusinessSlug(slug: string): boolean {
  return isSharedDemoPageSlug(slug);
}

export function resolveBusinessDisplayName(
  business: BusinessNameSource,
  locale: string,
): string {
  if (!isSharedDemoPageSlug(business.slug)) {
    return business.name;
  }

  const seed = getDemoBusinessSeed(business.slug);
  if (!seed) {
    return business.name;
  }

  return locale.startsWith("ru") ? seed.nameRu : seed.name;
}
