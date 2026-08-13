import { spawnSync } from "node:child_process";

const CONFIG_FILE = "configs/cypress.config.ts";
const CYPRESS_COMMANDS = new Set([
  "run",
  "open",
  "install",
  "verify",
  "cache",
  "info",
  "help",
  "version",
]);

const extraArgs = process.argv.slice(2);

function withConfigFile(args) {
  if (args.includes("--config-file")) {
    return args;
  }
  return ["--config-file", CONFIG_FILE, ...args];
}

const [maybeCommand, ...rest] = extraArgs;
const args = CYPRESS_COMMANDS.has(maybeCommand)
  ? [maybeCommand, ...withConfigFile(rest)]
  : withConfigFile(extraArgs);

const env = { ...process.env };
delete env.ELECTRON_RUN_AS_NODE;

const result = spawnSync("npx", ["cypress", ...args], {
  stdio: "inherit",
  env,
});

process.exit(result.status ?? 1);
