import { createHmac, timingSafeEqual } from "node:crypto";

export const MIN_FORM_SUBMIT_MS = 2_500;
export const MAX_FORM_TOKEN_AGE_MS = 30 * 60 * 1_000;

function getSigningSecret(): string {
  return (
    process.env.SUPABASE_SECRET_KEY ??
    process.env.SUPABASE_SERVICE_ROLE_KEY ??
    "myplace-dev-form-token"
  );
}

function signPayload(payload: string): string {
  return createHmac("sha256", getSigningSecret())
    .update(payload)
    .digest("base64url");
}

export function createFormTimingTokenAt(issuedAtMs: number): string {
  const payload = String(issuedAtMs);
  return `${payload}.${signPayload(payload)}`;
}

export function createFormTimingToken(): string {
  return createFormTimingTokenAt(Date.now());
}

export type FormTimingVerification =
  | { ok: true }
  | { ok: false; reason: "invalid" | "too_fast" | "expired" };

export function verifyFormTimingToken(token: string): FormTimingVerification {
  const separator = token.lastIndexOf(".");
  if (separator <= 0) {
    return { ok: false, reason: "invalid" };
  }

  const payload = token.slice(0, separator);
  const signature = token.slice(separator + 1);
  if (!payload || !signature) {
    return { ok: false, reason: "invalid" };
  }

  const expected = signPayload(payload);
  const signatureBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);
  if (
    signatureBuffer.length !== expectedBuffer.length ||
    !timingSafeEqual(signatureBuffer, expectedBuffer)
  ) {
    return { ok: false, reason: "invalid" };
  }

  const issuedAt = Number(payload);
  if (!Number.isFinite(issuedAt)) {
    return { ok: false, reason: "invalid" };
  }

  const ageMs = Date.now() - issuedAt;
  if (ageMs < MIN_FORM_SUBMIT_MS) {
    return { ok: false, reason: "too_fast" };
  }

  if (ageMs > MAX_FORM_TOKEN_AGE_MS) {
    return { ok: false, reason: "expired" };
  }

  return { ok: true };
}
