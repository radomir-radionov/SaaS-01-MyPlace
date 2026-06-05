export type AuthRole = "client" | "owner";

export function getAuthCredentials(
  role: AuthRole,
): { email: string; password: string } | null {
  const email = Cypress.env(
    role === "owner" ? "E2E_OWNER_EMAIL" : "E2E_CLIENT_EMAIL",
  ) as string | undefined;
  const password = Cypress.env(
    role === "owner" ? "E2E_OWNER_PASSWORD" : "E2E_CLIENT_PASSWORD",
  ) as string | undefined;

  if (!email || !password) return null;
  return { email, password };
}

export function hasAuthCredentials(role: AuthRole): boolean {
  return getAuthCredentials(role) !== null;
}

export function assertAuthCredentialsInCi(role: AuthRole): void {
  if (!Cypress.env("CI")) return;
  if (Cypress.env("E2E_SKIP_AUTH")) return;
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
  if (Cypress.env("E2E_SKIP_AUTH")) {
    this.skip();
    return false;
  }
  assertAuthCredentialsInCi(role);
  if (!hasAuthCredentials(role) && !Cypress.env("CI")) {
    this.skip();
    return false;
  }
  return true;
}
