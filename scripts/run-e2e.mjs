import { spawnSync } from "node:child_process";

import { applyE2ePortEnv, e2eWaitOn } from "./e2e-port.mjs";
import { loadDotenv } from "./load-dotenv.mjs";
import { prepareE2e } from "./prepare-e2e.mjs";

loadDotenv();
applyE2ePortEnv();
process.env.CI = "true";
// Auth/contact APIs enforce Turnstile when a secret is set; Cypress cannot solve widgets.
process.env.TURNSTILE_ENABLED = "false";

if (prepareE2e()) {
  process.env.CYPRESS_E2E_SKIP_AUTH = "1";
} else {
  delete process.env.CYPRESS_E2E_SKIP_AUTH;
}

const cypressArgs = process.argv.slice(2);
const cypressCommand =
  cypressArgs.length > 0
    ? `node scripts/run-cypress.mjs run --browser electron ${cypressArgs.join(" ")}`
    : "npm run e2e:run";

const result = spawnSync(
  "npx",
  [
    "start-server-and-test",
    "npm run dev",
    e2eWaitOn(),
    cypressCommand,
  ],
  { stdio: "inherit", env: process.env },
);

process.exit(result.status ?? 1);
