import path from "node:path";
import { fileURLToPath } from "node:url";
import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const projectDir = path.dirname(fileURLToPath(import.meta.url));
const emptyPolyfill = path.join(projectDir, "src/shared/lib/empty-polyfill.js");
const emptyPolyfillRelative = "./src/shared/lib/empty-polyfill.js";
const tfjsServerShim = path.join(projectDir, "src/shared/lib/tensorflow/tfjs-server.ts");
const tfjsServerShimRelative = "./src/shared/lib/tensorflow/tfjs-server.ts";

const nextConfig: NextConfig = {
  // Next.js 16: Turbopack is default; optional top-level config
  transpilePackages: [],
  // NSFWJS + TF.js stay external so Next does not bundle model weights into every chunk.
  serverExternalPackages: [
    "@tensorflow/tfjs-core",
    "@tensorflow/tfjs-backend-cpu",
    "sharp",
  ],
  // Shrink serverless traces (see Vercel 250 MB guide / Next outputFileTracing).
  // We only load MobileNetV2Mid + CPU backend; drop unused models and native leftovers.
  outputFileTracingExcludes: {
    "*": [
      "./node_modules/@tensorflow/tfjs-node/**/*",
      "./node_modules/@tensorflow/tfjs-backend-wasm/**/*",
      "./node_modules/nsfwjs/dist/browser/**/*",
      "./node_modules/nsfwjs/dist/models/inception_v3/**/*",
      "./node_modules/nsfwjs/dist/models/mobilenet_v2/**/*",
      "./node_modules/nsfwjs/dist/cjs/**/*",
    ],
  },
  // Next.js always bundles polyfill-module (~12 KiB) regardless of browserslist.
  // Our targets (Chrome/Edge/Firefox 111+, Safari 16.4+) support these APIs natively.
  turbopack: {
    resolveAlias: {
      "../build/polyfills/polyfill-module": emptyPolyfillRelative,
      "next/dist/build/polyfills/polyfill-module": emptyPolyfillRelative,
      "@tensorflow/tfjs": tfjsServerShimRelative,
    },
  },
  images: {
    // Must include every `quality` passed to next/image (see business image helpers).
    qualities: [68, 70, 72, 75],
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
    config.resolve.alias = {
      ...config.resolve.alias,
      "../build/polyfills/polyfill-module": emptyPolyfill,
      "next/dist/build/polyfills/polyfill-module": emptyPolyfill,
      "@tensorflow/tfjs": tfjsServerShim,
    };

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
