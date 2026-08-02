export type AuthRole = "owner";

function hasAuthCredentials(): boolean {
  return Boolean(Cypress.expose("HAS_E2E_OWNER"));
}

export function assertAuthCredentialsInCi(role: AuthRole): void {
  if (!Cypress.expose("CI")) return;
  if (Cypress.expose("E2E_SKIP_AUTH")) return;
  if (!hasAuthCredentials()) {
    throw new Error(
      `Missing E2E_${role.toUpperCase()}_EMAIL / E2E_${role.toUpperCase()}_PASSWORD in CI`,
    );
  }
}

/** Call from `beforeEach(function () { ... })` in authenticated specs. */
export function skipUnlessAuthRole(
  this: Mocha.Context,
  role: AuthRole,
): boolean {
  if (Cypress.expose("E2E_SKIP_AUTH")) {
    this.skip();
    return false;
  }
  assertAuthCredentialsInCi(role);
  if (!hasAuthCredentials() && !Cypress.expose("CI")) {
    this.skip();
    return false;
  }
  return true;
}

export function authEnvKeys(role: AuthRole): {
  emailKey: "E2E_OWNER_EMAIL";
  passwordKey: "E2E_OWNER_PASSWORD";
} {
  void role;
  return {
    emailKey: "E2E_OWNER_EMAIL",
    passwordKey: "E2E_OWNER_PASSWORD",
  };
}
