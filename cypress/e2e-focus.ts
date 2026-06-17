/**
 * Specs run when `CYPRESS_E2E_FOCUS=1` (`npm run e2e:focus`).
 * Add or remove paths here to tune focused failure runs — test bodies stay unchanged.
 */
export const e2eFocusSpecs = [
  "cypress/e2e/client-catalog-consumer.cy.ts",
  "cypress/e2e/client-consumer.cy.ts",
  "cypress/e2e/guest-business.cy.ts",
] as const;
