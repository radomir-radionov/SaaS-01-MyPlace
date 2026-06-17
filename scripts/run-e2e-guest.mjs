import { spawnSync } from "node:child_process";

import { applyE2ePortEnv, e2eWaitOn } from "./e2e-port.mjs";
import { loadDotenv } from "./load-dotenv.mjs";

loadDotenv();
applyE2ePortEnv();
process.env.CYPRESS_E2E_SKIP_AUTH = "1";

const result = spawnSync(
  "npx",
  [
    "start-server-and-test",
    "npm run dev",
    e2eWaitOn(),
    "npm run e2e:run",
  ],
  { stdio: "inherit", env: process.env },
);

process.exit(result.status ?? 1);
