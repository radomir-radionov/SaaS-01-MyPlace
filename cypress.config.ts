import { defineConfig } from "cypress";

export default defineConfig({
  video: false,
  screenshotOnRunFailure: true,
  e2e: {
    baseUrl: process.env.CYPRESS_BASE_URL ?? "http://localhost:3000",
    specPattern: "cypress/e2e/**/*.cy.{ts,tsx}",
    supportFile: "cypress/support/e2e.ts",
    env: {
      E2E_CLIENT_EMAIL: process.env.E2E_CLIENT_EMAIL,
      E2E_CLIENT_PASSWORD: process.env.E2E_CLIENT_PASSWORD,
      E2E_OWNER_EMAIL: process.env.E2E_OWNER_EMAIL,
      E2E_OWNER_PASSWORD: process.env.E2E_OWNER_PASSWORD,
      E2E_SKIP_AUTH: process.env.CYPRESS_E2E_SKIP_AUTH,
      CI: process.env.CI,
    },
  },
});
