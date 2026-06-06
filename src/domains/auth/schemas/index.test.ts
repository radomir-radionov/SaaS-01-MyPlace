import { describe, expect, test } from "vitest";

import * as authSchemas from "@/domains/auth/schemas";

describe("auth schema barrel", () => {
  test("re-exports sign-up and sign-in schemas", () => {
    expect(authSchemas.signUpSchema).toBeDefined();
    expect(authSchemas.signInPasswordSchema).toBeDefined();
    expect(authSchemas.forgotPasswordSchema).toBeDefined();
  });
});
