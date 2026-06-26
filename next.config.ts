import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const nextConfig: NextConfig = {
  // Next.js 16: Turbopack is default; optional top-level config
  transpilePackages: [],
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "*.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
    ],
  },
  experimental: {
    /** Inline global CSS in HTML — removes render-blocking layout.css on first paint. */
    inlineCss: true,
    // Tree-shake heavy barrel packages → smaller dev graphs / faster compiles.
    optimizePackageImports: [
      "lucide-react",
      "framer-motion",
      "@radix-ui/react-accordion",
      "@radix-ui/react-alert-dialog",
      "@radix-ui/react-dialog",
      "@radix-ui/react-dropdown-menu",
      "@radix-ui/react-label",
      "@radix-ui/react-select",
      "@radix-ui/react-separator",
      "@radix-ui/react-slot",
      "@radix-ui/react-tabs",
      "@radix-ui/react-toast",
    ],
  },
  // Inline publishable Supabase config for the browser bundle without `NEXT_PUBLIC_*` in `.env` files.
  // Never add service-role or DB password here.
  env: {
    SUPABASE_URL: process.env.SUPABASE_URL ?? "",
    SUPABASE_PUBLISHABLE_KEY: process.env.SUPABASE_PUBLISHABLE_KEY ?? "",
  },
  webpack: (config) => {
    const ignored = config.watchOptions?.ignored;
    const ignoredEntries = Array.isArray(ignored)
      ? ignored
      : ignored != null
        ? [ignored]
        : [];
    const ignoredList = ignoredEntries.filter(
      (item): item is string => typeof item === "string" && item.length > 0,
    );
    const extraIgnored = [
      "**/tsconfig.tsbuildinfo",
      "**/.next/**",
      "**/.cursor/**",
      "**/.vercel/**",
      "**/supabase/.temp/**",
      "**/image.png",
      "**/niche---global-business-network/**",
      "**/niche---global-business-network (1)/**",
      "**/niche---global-business-network (2)/**",
    ];
    config.watchOptions = {
      ...config.watchOptions,
      ignored: [...ignoredList, ...extraIgnored],
    };
    return config;
  },
};

const withNextIntl = createNextIntlPlugin("./src/shared/i18n/request.ts");
export default withNextIntl(nextConfig);
