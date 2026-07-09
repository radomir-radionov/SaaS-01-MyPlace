import { afterEach, describe, expect, test, vi } from "vitest";

import {
  getLegalOperatorDetails,
  getLegalOperatorDetailsForLocale,
  hasConfiguredLegalOperatorDetails,
} from "./legal";

describe("legal operator details", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  test("uses primary env for default locale details", () => {
    vi.stubEnv("LEGAL_OPERATOR_NAME", "Радионов Р.Н.");
    vi.stubEnv("LEGAL_OPERATOR_EMAIL", "op@example.com");
    vi.stubEnv("LEGAL_OPERATOR_ADDRESS", "РБ, Могилёв");

    expect(getLegalOperatorDetails()).toEqual({
      name: "Радионов Р.Н.",
      email: "op@example.com",
      address: "РБ, Могилёв",
    });
  });

  test("uses EN overrides on en locale when set", () => {
    vi.stubEnv("LEGAL_OPERATOR_NAME", "Радионов Р.Н.");
    vi.stubEnv("LEGAL_OPERATOR_EMAIL", "op@example.com");
    vi.stubEnv("LEGAL_OPERATOR_ADDRESS", "РБ, Могилёв");
    vi.stubEnv("LEGAL_OPERATOR_NAME_EN", "Radionov R. N.");
    vi.stubEnv("LEGAL_OPERATOR_ADDRESS_EN", "Republic of Belarus, Mogilev");

    expect(getLegalOperatorDetailsForLocale("en")).toEqual({
      name: "Radionov R. N.",
      email: "op@example.com",
      address: "Republic of Belarus, Mogilev",
    });
  });

  test("falls back to primary on en locale when EN vars unset", () => {
    vi.stubEnv("LEGAL_OPERATOR_NAME", "Радионов Р.Н.");
    vi.stubEnv("LEGAL_OPERATOR_EMAIL", "op@example.com");
    vi.stubEnv("LEGAL_OPERATOR_ADDRESS", "РБ, Могилёв");

    expect(getLegalOperatorDetailsForLocale("en")).toEqual(
      getLegalOperatorDetails(),
    );
  });

  test("keeps primary on ru locale even when EN vars set", () => {
    vi.stubEnv("LEGAL_OPERATOR_NAME", "Радионов Р.Н.");
    vi.stubEnv("LEGAL_OPERATOR_EMAIL", "op@example.com");
    vi.stubEnv("LEGAL_OPERATOR_ADDRESS", "РБ, Могилёв");
    vi.stubEnv("LEGAL_OPERATOR_NAME_EN", "Radionov R. N.");

    expect(getLegalOperatorDetailsForLocale("ru").name).toBe("Радионов Р.Н.");
  });

  test("hasConfiguredLegalOperatorDetails requires primary trio", () => {
    vi.stubEnv("LEGAL_OPERATOR_NAME", "");
    vi.stubEnv("LEGAL_OPERATOR_EMAIL", "");
    vi.stubEnv("LEGAL_OPERATOR_ADDRESS", "");
    expect(hasConfiguredLegalOperatorDetails()).toBe(false);

    vi.stubEnv("LEGAL_OPERATOR_NAME", "Name");
    vi.stubEnv("LEGAL_OPERATOR_EMAIL", "a@b.c");
    vi.stubEnv("LEGAL_OPERATOR_ADDRESS", "Address");
    expect(hasConfiguredLegalOperatorDetails()).toBe(true);
  });
});
