/** Shared horizontal rhythm for public business pages (fills `--app-max-width` / 1920px). */
const pageMainHorizontalClassName =
  "px-2.5 min-[375px]:px-4 sm:px-5 md:px-6 lg:px-8 xl:px-10 2xl:px-12";

/** Pulls main content over the profile banner — only on `/business/[slug]`. */
const pageMainHeroOverlapClassName = "-mt-12 sm:-mt-16";

const pageMainBaseClassName = `relative w-full min-w-0 ${pageMainHorizontalClassName}`;

/** Workspace page editor — coordinates z-index with editable banner (see globals.css). */
export const pageWorkspaceHeroMainClassName = "page-workspace-hero-main";

export function pageMainClassName(embedded: boolean) {
  const overlap = `${pageMainHeroOverlapClassName} ${pageMainBaseClassName}`;
  return embedded
    ? `${overlap} pb-8 ${pageWorkspaceHeroMainClassName}`
    : `${overlap} pb-10`;
}

/** Item detail pages have no banner — skip hero overlap negative margin. */
export function catalogItemPageMainClassName(padBottom = false) {
  return padBottom ? `${pageMainBaseClassName} pb-10` : pageMainBaseClassName;
}
