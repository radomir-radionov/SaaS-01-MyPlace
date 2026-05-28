/** Shared horizontal rhythm for public business pages (fills `--app-max-width` / 1920px). */
const pageMainBaseClassName =
  "relative w-full -mt-12 px-4 sm:-mt-16 sm:px-6 md:px-8 xl:px-10";

export function pageMainClassName(embedded: boolean) {
  return embedded
    ? `${pageMainBaseClassName} pb-8`
    : `${pageMainBaseClassName} pb-10`;
}

export function pageMainReviewsClassName() {
  return `${pageMainBaseClassName} pb-20`;
}
