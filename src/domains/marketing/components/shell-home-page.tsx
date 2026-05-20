"use client";

import { HomeCatalogSearchContent } from "@/domains/marketing/components/home-catalog-search-content";

/** Public catalog home — auth resolves inside child for follow/cart actions only. */
export function ShellHomePage() {
  return <HomeCatalogSearchContent />;
}
