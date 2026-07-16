import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

import {
  HUMAN_SESSION_COOKIE,
  HUMAN_SESSION_TTL_MS,
  HUMAN_SESSION_UI_COOKIE,
} from "@/shared/lib/abuse/human-session-constants";

export {
  HUMAN_SESSION_COOKIE,
  HUMAN_SESSION_TTL_MS,
  HUMAN_SESSION_UI_COOKIE,
} from "@/shared/lib/abuse/human-session-constants";

function getSigningSecret(): string {
  return (
    process.env.TURNSTILE_SECRET_KEY?.trim() ||
    process.env.SUPABASE_SECRET_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    "myplace-dev-human-session"
  );
}

function signPayload(payload: string): string {
  return createHmac("sha256", getSigningSecret())
    .update(payload)
    .digest("base64url");
}

function cookieOptions(maxAgeSeconds: number) {
  return {
    httpOnly: true as const,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: maxAgeSeconds,
  };
}

function uiCookieOptions(maxAgeSeconds: number) {
  return {
    httpOnly: false as const,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: maxAgeSeconds,
  };
}

/** `expMs.signature` — browser-bound via HttpOnly signed cookie (not IP-bound; VPNs change exit IPs). */
export function createHumanSessionToken(nowMs = Date.now()): string {
  const expMs = nowMs + HUMAN_SESSION_TTL_MS;
  const payload = String(expMs);
  return `${payload}.${signPayload(payload)}`;
}

export function verifyHumanSessionToken(
  token: string,
  nowMs = Date.now(),
): boolean {
  const lastDot = token.lastIndexOf(".");
  if (lastDot <= 0) return false;

  const payload = token.slice(0, lastDot);
  const signature = token.slice(lastDot + 1);
  if (!payload || !signature) return false;

  const expected = signPayload(payload);
  const signatureBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);
  if (
    signatureBuffer.length !== expectedBuffer.length ||
    !timingSafeEqual(signatureBuffer, expectedBuffer)
  ) {
    return false;
  }

  const expMs = Number(payload);
  if (!Number.isFinite(expMs) || expMs <= nowMs) return false;

  return true;
}

export async function hasValidHumanSession(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(HUMAN_SESSION_COOKIE)?.value;
  if (!token) return false;
  return verifyHumanSessionToken(token);
}

export async function markHumanSession(): Promise<void> {
  const token = createHumanSessionToken();
  const maxAgeSeconds = Math.floor(HUMAN_SESSION_TTL_MS / 1000);
  const cookieStore = await cookies();
  cookieStore.set(HUMAN_SESSION_COOKIE, token, cookieOptions(maxAgeSeconds));
  cookieStore.set(HUMAN_SESSION_UI_COOKIE, "1", uiCookieOptions(maxAgeSeconds));
}

export async function clearHumanSession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(HUMAN_SESSION_COOKIE);
  cookieStore.delete(HUMAN_SESSION_UI_COOKIE);
}
