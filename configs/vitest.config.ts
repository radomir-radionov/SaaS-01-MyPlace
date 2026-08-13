import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    environment: "node",
    setupFiles: ["./src/test/vitest-setup.ts"],
    exclude: ["**/node_modules/**", "src/_archive/**"],
    coverage: {
      provider: "v8",
      include: [
        "src/domains/**/schemas/**",
        "src/shared/i18n/auth-paths.ts",
        "src/app/api/_lib/**",
        "src/app/api/**/route.ts",
        "src/domains/auth/user-role.ts",
      ],
      thresholds: {
        lines: 98,
        functions: 99,
        branches: 87,
        statements: 97,
        "src/app/api/_lib/**": {
          lines: 100,
          functions: 100,
          branches: 85,
          statements: 96,
        },
        "src/domains/**/schemas/**": {
          lines: 97,
          functions: 80,
          branches: 100,
          statements: 96,
        },
        "src/domains/auth/user-role.ts": {
          lines: 100,
          functions: 100,
          branches: 90,
          statements: 93,
        },
        "src/shared/i18n/auth-paths.ts": {
          lines: 97,
          functions: 100,
          branches: 85,
          statements: 97,
        },
      },
    },
  },
});
