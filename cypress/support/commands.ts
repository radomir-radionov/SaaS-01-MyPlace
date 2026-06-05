import {
  assertAuthCredentialsInCi,
  authEnvKeys,
  type AuthRole,
} from "./auth";

Cypress.Commands.add("loginWithRole", (role: AuthRole) => {
  const { emailKey, passwordKey } = authEnvKeys(role);

  return cy.env([emailKey, passwordKey]).then((env) => {
    const email = env[emailKey];
    const password = env[passwordKey];

    if (!email || !password) {
      if (Cypress.expose("CI") && !Cypress.expose("E2E_SKIP_AUTH")) {
        throw new Error(`Missing E2E credentials for ${role} in CI`);
      }
      cy.log(`Skipping login: missing ${role} E2E credentials`);
      return cy.wrap(false, { log: false });
    }

    return cy
      .request({
        method: "POST",
        url: "/api/auth/sign-in-password",
        body: { email, password },
        failOnStatusCode: false,
      })
      .then((response) => {
        const ok = response.status === 200;
        if (!ok) {
          const detail =
            typeof response.body === "object" && response.body !== null
              ? JSON.stringify(response.body)
              : String(response.body ?? "");
          cy.log(
            `Login failed for ${role}: status ${response.status}${detail ? ` — ${detail}` : ""}`,
          );
        }
        return cy.wrap(ok, { log: false });
      });
  });
});

Cypress.Commands.add("logout", () => {
  cy.request({
    method: "POST",
    url: "/api/auth/sign-out",
    failOnStatusCode: false,
  });
});

/** Clears server session and stubs `/api/auth/me` as guest for stable guest-only specs. */
Cypress.Commands.add("ensureGuestSession", () => {
  cy.logout();
  cy.intercept("GET", "**/api/auth/me*", {
    statusCode: 200,
    body: { user: null },
  }).as("guestAuthMe");
});

Cypress.Commands.add("clearConsumerStorage", () => {
  cy.window().then((win) => {
    for (const key of Object.keys(win.localStorage)) {
      if (key.startsWith("myplace-")) {
        win.localStorage.removeItem(key);
      }
    }
  });
});

Cypress.Commands.add("requireAuthInCi", (role: AuthRole) => {
  assertAuthCredentialsInCi(role);
});

declare global {
  namespace Cypress {
    interface Chainable {
      loginWithRole(role: AuthRole): Chainable<boolean>;
      logout(): Chainable<void>;
      ensureGuestSession(): Chainable<void>;
      clearConsumerStorage(): Chainable<void>;
      requireAuthInCi(role: AuthRole): Chainable<void>;
    }
  }
}
