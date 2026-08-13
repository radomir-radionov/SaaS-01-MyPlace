import { spawnSync } from "node:child_process";

const env = { ...process.env };
delete env.ELECTRON_RUN_AS_NODE;

const extraArgs = process.argv.slice(2);
const args = extraArgs.includes("--config-file")
  ? extraArgs
  : ["--config-file", "configs/cypress.config.ts", ...extraArgs];

const result = spawnSync("npx", ["cypress", ...args], {
  stdio: "inherit",
  env,
});

process.exit(result.status ?? 1);
