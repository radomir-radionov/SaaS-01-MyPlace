/**
 * Specs run when `CYPRESS_E2E_FOCUS=1` (`npm run e2e:focus`).
 * Full suite — keep in sync with all files under cypress/e2e/.
 */
export const e2eFocusSpecs = [
  "cypress/e2e/auth-guards.cy.ts",
  "cypress/e2e/auth-ui.cy.ts",
  "cypress/e2e/authenticated-user-flows.cy.ts",
  "cypress/e2e/client-catalog-consumer.cy.ts",
  "cypress/e2e/client-consumer.cy.ts",
  "cypress/e2e/client-guards.cy.ts",
  "cypress/e2e/client-messages.cy.ts",
  "cypress/e2e/client-profile.cy.ts",
  "cypress/e2e/client-reviews.cy.ts",
  "cypress/e2e/guest-business.cy.ts",
  "cypress/e2e/guest-catalog-guards.cy.ts",
  "cypress/e2e/guest-catalog.cy.ts",
  "cypress/e2e/guest-marketing.cy.ts",
  "cypress/e2e/locale.cy.ts",
  "cypress/e2e/owner-catalog.cy.ts",
  "cypress/e2e/owner-claim-demo.cy.ts",
  "cypress/e2e/owner-shopper.cy.ts",
  "cypress/e2e/owner-workspace.cy.ts",
  "cypress/e2e/public-smoke.cy.ts",
] as const;
