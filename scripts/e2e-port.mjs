/** @returns {string} E2E dev server port (Next.js `PORT`, default 3000). */
export function e2ePort() {
  return process.env.PORT?.trim() || "3000";
}

/** @returns {string} Cypress `baseUrl` and wait-on target. */
export function e2eBaseUrl() {
  const port = e2ePort();
  return process.env.CYPRESS_BASE_URL?.trim() || `http://localhost:${port}`;
}

/** @returns {string} `start-server-and-test` wait-on URL. */
export function e2eWaitOn() {
  const port = e2ePort();
  return `http-get://localhost:${port}`;
}

/** Sync `PORT` / `CYPRESS_BASE_URL` on `process.env` for child processes. */
export function applyE2ePortEnv() {
  const port = e2ePort();
  process.env.PORT = port;
  if (!process.env.CYPRESS_BASE_URL?.trim()) {
    process.env.CYPRESS_BASE_URL = `http://localhost:${port}`;
  }
}
