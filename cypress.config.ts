import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { defineConfig } from "cypress";

import { e2eFocusSpecs } from "./cypress/e2e-focus";

function unquoteEnvValue(value: string): string {
  let next = value.trim();
  if (
    (next.startsWith('"') && next.endsWith('"')) ||
    (next.startsWith("'") && next.endsWith("'"))
  ) {
    return next.slice(1, -1);
  }
  if (next.startsWith('"') || next.startsWith("'")) next = next.slice(1);
  if (next.endsWith('"') || next.endsWith("'")) next = next.slice(0, -1);
  return next.trim();
}

function loadDotenvFiles() {
  for (const file of [".env", ".env.local"]) {
    const path = join(process.cwd(), file);
    if (!existsSync(path)) continue;

    for (const line of readFileSync(path, "utf8").split("\n")) {
      let trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      if (trimmed.endsWith("\\")) trimmed = trimmed.slice(0, -1).trimEnd();

      const eq = trimmed.indexOf("=");
      if (eq === -1) continue;

      const key = trimmed.slice(0, eq).trim();
      process.env[key] = unquoteEnvValue(trimmed.slice(eq + 1));
    }
  }
}

loadDotenvFiles();

function trimEnv(value: string | undefined): string | undefined {
  return value?.trim();
}

const isCi = Boolean(process.env.CI);

export default defineConfig({
  projectId: 'c9eq92',
  allowCypressEnv: false,
  video: false,
  screenshotOnRunFailure: true,
  expose: {
    CI: isCi,
    E2E_SKIP_AUTH: process.env.CYPRESS_E2E_SKIP_AUTH === "1",
  },
  e2e: {
    experimentalRunAllSpecs: true,
    defaultCommandTimeout: isCi ? 20_000 : 15_000,
    requestTimeout: isCi ? 15_000 : 10_000,
    responseTimeout: isCi ? 30_000 : 15_000,
    pageLoadTimeout: isCi ? 60_000 : 30_000,
    baseUrl:
      process.env.CYPRESS_BASE_URL?.trim() ||
      `http://localhost:${process.env.PORT?.trim() || "3000"}`,
    specPattern:
      process.env.CYPRESS_E2E_FOCUS === "1"
        ? [...e2eFocusSpecs]
        : "cypress/e2e/**/*.cy.{ts,tsx}",
    supportFile: "cypress/support/e2e.ts",
    env: {
      E2E_CLIENT_EMAIL: trimEnv(process.env.E2E_CLIENT_EMAIL),
      E2E_CLIENT_PASSWORD: trimEnv(process.env.E2E_CLIENT_PASSWORD),
      E2E_OWNER_EMAIL: trimEnv(process.env.E2E_OWNER_EMAIL),
      E2E_OWNER_PASSWORD: trimEnv(process.env.E2E_OWNER_PASSWORD),
    },
    setupNodeEvents(_on, config) {
      config.expose = {
        ...config.expose,
        HAS_E2E_CLIENT: Boolean(
          trimEnv(process.env.E2E_CLIENT_EMAIL) &&
            trimEnv(process.env.E2E_CLIENT_PASSWORD),
        ),
        HAS_E2E_OWNER: Boolean(
          trimEnv(process.env.E2E_OWNER_EMAIL) &&
            trimEnv(process.env.E2E_OWNER_PASSWORD),
        ),
      };
      return config;
    },
  },
});
