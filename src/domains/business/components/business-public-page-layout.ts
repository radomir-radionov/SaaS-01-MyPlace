export function pageMainClassName(embedded: boolean) {
  return embedded
    ? "relative w-full max-w-none -mt-12 px-4 pb-8 sm:-mt-16 md:px-8 xl:px-10"
    : "relative mx-auto max-w-5xl -mt-12 px-6 pb-10 sm:-mt-16";
}
