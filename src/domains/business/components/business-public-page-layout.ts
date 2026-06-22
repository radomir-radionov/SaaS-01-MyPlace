/** Shared horizontal rhythm for public business pages (fills `--app-max-width` / 1920px). */
const pageMainBaseClassName =
  "relative w-full -mt-12 px-3 min-[375px]:px-4 sm:-mt-16 sm:px-5 md:px-6 lg:px-8 xl:px-10 2xl:px-12";

export function pageMainClassName(embedded: boolean) {
  return embedded
    ? `${pageMainBaseClassName} pb-8`
    : `${pageMainBaseClassName} pb-10`;
}

export function pageMainReviewsClassName() {
  return `${pageMainBaseClassName} pb-20`;
}
