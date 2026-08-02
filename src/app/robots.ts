import type { MetadataRoute } from "next";

import { getMetadataSiteUrl, joinSitePath } from "@/shared/lib/site-url";

export default async function robots(): Promise<MetadataRoute.Robots> {
  const base = await getMetadataSiteUrl();

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/business/", "/explore/"],
        disallow: [
          "/api/",
          "/profile",
          "/settings",
          "/pages",
          "/your-page",
          "/sign-in",
          "/sign-up",
          "/forgot-password",
          "/auth/",
        ],
      },
    ],
    sitemap: joinSitePath(base, "/sitemap.xml"),
  };
}
