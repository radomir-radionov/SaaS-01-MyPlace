import { spawnSync } from "node:child_process";

import { loadDotenv } from "./load-dotenv.mjs";
import { prepareE2e } from "./prepare-e2e.mjs";

loadDotenv();
process.env.CI = "true";

if (prepareE2e()) {
  process.env.CYPRESS_E2E_SKIP_AUTH = "1";
} else {
  delete process.env.CYPRESS_E2E_SKIP_AUTH;
}

const result = spawnSync(
  "npx",
  [
    "start-server-and-test",
    "npm run dev",
    "http-get://localhost:3000",
    "npm run e2e:run",
  ],
  { stdio: "inherit", env: process.env },
);

process.exit(result.status ?? 1);
