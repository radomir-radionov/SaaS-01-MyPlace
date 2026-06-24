import type { MetadataRoute } from "next";

import { getSiteUrl } from "@/shared/lib/site-url";

export default function robots(): MetadataRoute.Robots {
  const base = getSiteUrl().replace(/\/$/, "");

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
          "/overview",
          "/following",
          "/favorites",
          "/requests",
          "/messages",
          "/cart",
          "/sign-in",
          "/sign-up",
          "/forgot-password",
          "/auth/",
        ],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
  };
}
