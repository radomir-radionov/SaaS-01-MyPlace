import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

function unquote(value) {
  let next = value.trim();
  if (
    (next.startsWith('"') && next.endsWith('"')) ||
    (next.startsWith("'") && next.endsWith("'"))
  ) {
    return next.slice(1, -1);
  }
  if (next.startsWith('"') || next.startsWith("'")) {
    next = next.slice(1);
  }
  if (next.endsWith('"') || next.endsWith("'")) {
    next = next.slice(0, -1);
  }
  return next.trim();
}

function parseEnvLine(line) {
  let trimmed = line.trim();
  if (!trimmed || trimmed.startsWith("#")) return null;

  // Shell-style trailing `\` (line continuation), not part of the value.
  if (trimmed.endsWith("\\")) {
    trimmed = trimmed.slice(0, -1).trimEnd();
  }

  const eq = trimmed.indexOf("=");
  if (eq === -1) return null;

  const key = trimmed.slice(0, eq).trim();
  const value = unquote(trimmed.slice(eq + 1));
  return { key, value };
}

/** Load `.env` then `.env.local` (later files override). Mirrors Next.js precedence. */
export function loadDotenv(cwd = process.cwd()) {
  for (const file of [".env", ".env.local"]) {
    const path = join(cwd, file);
    if (!existsSync(path)) continue;

    for (const line of readFileSync(path, "utf8").split("\n")) {
      const parsed = parseEnvLine(line);
      if (!parsed) continue;
      process.env[parsed.key] = parsed.value;
    }
  }
}
