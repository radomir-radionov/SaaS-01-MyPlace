import { appendFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { loadDotenv } from "./load-dotenv.mjs";

loadDotenv();

function hasSupabaseEnv() {
  return Boolean(
    process.env.SUPABASE_URL &&
      process.env.SUPABASE_PUBLISHABLE_KEY &&
      (process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY),
  );
}

function hasE2eUserEnv() {
  return Boolean(
    process.env.E2E_CLIENT_EMAIL &&
      process.env.E2E_CLIENT_PASSWORD &&
      process.env.E2E_OWNER_EMAIL &&
      process.env.E2E_OWNER_PASSWORD,
  );
}

function runNodeScript(scriptName) {
  return spawnSync(process.execPath, [join("scripts", scriptName)], {
    stdio: "inherit",
    env: process.env,
  }).status === 0;
}

/** @returns {boolean} true when authenticated specs should be skipped */
export function prepareE2e() {
  if (!hasSupabaseEnv() || !hasE2eUserEnv()) {
    console.warn(
      "E2E: Supabase and/or E2E user env vars missing — running guest-only Cypress specs.",
    );
    return true;
  }

  if (!runNodeScript("seed-e2e-users.mjs")) {
    console.warn(
      "E2E: user seed failed (service role or profiles table). Continuing with sign-in verify.",
    );
  }

  if (runNodeScript("verify-e2e-auth.mjs")) {
    console.log("E2E: running full suite (Supabase + authenticated specs).");
    return false;
  }

  console.warn(
    "E2E: credentials are set but Supabase sign-in failed after seed — running guest-only specs.",
  );
  return true;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const skipAuth = prepareE2e();
  if (skipAuth && process.env.GITHUB_ENV) {
    appendFileSync(process.env.GITHUB_ENV, "CYPRESS_E2E_SKIP_AUTH=1\n");
  }
}
