import http from "node:http";
import { spawnSync } from "node:child_process";

import { applyE2ePortEnv, e2eBaseUrl, e2ePort } from "./e2e-port.mjs";
import { loadDotenv } from "./load-dotenv.mjs";
import { prepareE2e } from "./prepare-e2e.mjs";

loadDotenv();
applyE2ePortEnv();
process.env.CI = "true";
// Does not affect an already-running Next server — restart with TURNSTILE_ENABLED=false
// if login fails with a real (non-dummy) Turnstile secret.
process.env.TURNSTILE_ENABLED = "false";

if (prepareE2e()) {
  process.env.CYPRESS_E2E_SKIP_AUTH = "1";
} else {
  delete process.env.CYPRESS_E2E_SKIP_AUTH;
}

const baseUrl = e2eBaseUrl();
const port = e2ePort();
const cypressArgs = process.argv.slice(2);

function isServerReachable(url, timeoutMs = 3000) {
  return new Promise((resolve) => {
    const req = http.get(url, (res) => {
      res.resume();
      resolve(true);
    });
    req.on("error", () => resolve(false));
    req.setTimeout(timeoutMs, () => {
      req.destroy();
      resolve(false);
    });
  });
}

if (!(await isServerReachable(baseUrl))) {
  console.error(`E2E: no dev server at ${baseUrl}.`);
  console.error(`Start one in another terminal: PORT=${port} npm run dev`);
  process.exit(1);
}

console.log(`E2E: running Cypress against ${baseUrl} (no dev server start).`);

const result = spawnSync(
  "node",
  ["scripts/run-cypress.mjs", "run", "--browser", "electron", ...cypressArgs],
  { stdio: "inherit", env: process.env },
);

process.exit(result.status ?? 1);
