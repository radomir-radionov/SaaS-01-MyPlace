export type AuthRole = "client" | "owner";

function hasAuthCredentials(role: AuthRole): boolean {
  return role === "owner"
    ? Boolean(Cypress.expose("HAS_E2E_OWNER"))
    : Boolean(Cypress.expose("HAS_E2E_CLIENT"));
}

export function assertAuthCredentialsInCi(role: AuthRole): void {
  if (!Cypress.expose("CI")) return;
  if (Cypress.expose("E2E_SKIP_AUTH")) return;
  if (!hasAuthCredentials(role)) {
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
  if (!hasAuthCredentials(role) && !Cypress.expose("CI")) {
    this.skip();
    return false;
  }
  return true;
}

export function authEnvKeys(role: AuthRole): {
  emailKey: "E2E_CLIENT_EMAIL" | "E2E_OWNER_EMAIL";
  passwordKey: "E2E_CLIENT_PASSWORD" | "E2E_OWNER_PASSWORD";
} {
  if (role === "owner") {
    return {
      emailKey: "E2E_OWNER_EMAIL",
      passwordKey: "E2E_OWNER_PASSWORD",
    };
  }
  return {
    emailKey: "E2E_CLIENT_EMAIL",
    passwordKey: "E2E_CLIENT_PASSWORD",
  };
}
