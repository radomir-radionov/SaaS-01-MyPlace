import { describe, expect, test } from "vitest";

import {
  createFormTimingTokenAt,
  MAX_FORM_TOKEN_AGE_MS,
  MIN_FORM_SUBMIT_MS,
  verifyFormTimingToken,
} from "@/shared/lib/abuse/form-timing";

describe("form timing tokens", () => {
  test("accepts tokens older than the minimum submit delay", () => {
    const token = createFormTimingTokenAt(Date.now() - MIN_FORM_SUBMIT_MS - 100);
    expect(verifyFormTimingToken(token)).toEqual({ ok: true });
  });

  test("rejects tokens submitted too quickly", () => {
    const token = createFormTimingTokenAt(Date.now() - 100);
    expect(verifyFormTimingToken(token)).toEqual({
      ok: false,
      reason: "too_fast",
    });
  });

  test("rejects expired tokens", () => {
    const token = createFormTimingTokenAt(
      Date.now() - MAX_FORM_TOKEN_AGE_MS - 1_000,
    );
    expect(verifyFormTimingToken(token)).toEqual({
      ok: false,
      reason: "expired",
    });
  });

  test("rejects tampered tokens", () => {
    const token = `${Date.now() - 10_000}.not-a-valid-signature`;
    expect(verifyFormTimingToken(token)).toEqual({
      ok: false,
      reason: "invalid",
    });
  });
});
