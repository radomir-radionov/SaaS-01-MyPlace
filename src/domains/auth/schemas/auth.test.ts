import { describe, expect, test } from "vitest";

import {
  forgotPasswordSchema,
  signInGoogleSchema,
  signInPasswordSchema,
  signUpSchema,
  updatePasswordSchema,
} from "@/domains/auth/schemas/auth";

describe("signUpSchema", () => {
  test("accepts valid client sign-up", () => {
    const result = signUpSchema.safeParse({
      name: "Alex",
      email: "alex@example.com",
      password: "password123",
      locale: "en",
      accountKind: "client",
      acceptedPrivacyPolicy: true,
      acceptedTermsOfService: true,
      formToken: "token",
    });
    expect(result.success).toBe(true);
  });

  test("accepts valid owner sign-up", () => {
    const result = signUpSchema.safeParse({
      name: "Owner",
      email: "owner@example.com",
      password: "password123",
      locale: "ru",
      accountKind: "owner",
      acceptedPrivacyPolicy: true,
      acceptedTermsOfService: true,
      formToken: "token",
    });
    expect(result.success).toBe(true);
  });

  test("rejects sign-up without form token", () => {
    expect(
      signUpSchema.safeParse({
        name: "Alex",
        email: "alex@example.com",
        password: "password123",
        locale: "en",
        accountKind: "client",
        acceptedPrivacyPolicy: true,
        acceptedTermsOfService: true,
      }).success,
    ).toBe(false);
  });

  test("rejects sign-up without privacy consent", () => {
    expect(
      signUpSchema.safeParse({
        name: "Alex",
        email: "alex@example.com",
        password: "password123",
        locale: "en",
        accountKind: "client",
      }).success,
    ).toBe(false);
  });

  test("rejects sign-up without terms acceptance", () => {
    expect(
      signUpSchema.safeParse({
        name: "Alex",
        email: "alex@example.com",
        password: "password123",
        locale: "en",
        accountKind: "client",
        acceptedPrivacyPolicy: true,
      }).success,
    ).toBe(false);
  });

  test("rejects short password and invalid email", () => {
    expect(
      signUpSchema.safeParse({
        name: "Alex",
        email: "not-an-email",
        password: "short",
        locale: "en",
        accountKind: "client",
        acceptedPrivacyPolicy: true,
        acceptedTermsOfService: true,
      }).success,
    ).toBe(false);
  });

  test("rejects empty name", () => {
    expect(
      signUpSchema.safeParse({
        name: "   ",
        email: "alex@example.com",
        password: "password123",
        locale: "en",
        accountKind: "client",
        acceptedPrivacyPolicy: true,
        acceptedTermsOfService: true,
      }).success,
    ).toBe(false);
  });
});

describe("signInPasswordSchema", () => {
  test("accepts valid credentials", () => {
    expect(
      signInPasswordSchema.safeParse({
        email: "user@example.com",
        password: "secret",
      }).success,
    ).toBe(true);
  });

  test("rejects missing password", () => {
    expect(
      signInPasswordSchema.safeParse({
        email: "user@example.com",
        password: "",
      }).success,
    ).toBe(false);
  });
});

describe("signInGoogleSchema", () => {
  test("accepts locale with optional next", () => {
    expect(
      signInGoogleSchema.safeParse({ locale: "en", next: "/profile" }).success,
    ).toBe(true);
  });

  test("accepts optional privacy and terms consent for sign-up OAuth", () => {
    expect(
      signInGoogleSchema.safeParse({
        locale: "ru",
        acceptedPrivacyPolicy: true,
        acceptedTermsOfService: true,
      }).success,
    ).toBe(true);
  });
});

describe("forgotPasswordSchema", () => {
  test("accepts email and locale", () => {
    expect(
      forgotPasswordSchema.safeParse({
        email: "user@example.com",
        locale: "en",
      }).success,
    ).toBe(true);
  });
});

describe("updatePasswordSchema", () => {
  test("requires minimum password length", () => {
    expect(updatePasswordSchema.safeParse({ password: "1234567" }).success).toBe(
      false,
    );
    expect(updatePasswordSchema.safeParse({ password: "12345678" }).success).toBe(
      true,
    );
  });
});
