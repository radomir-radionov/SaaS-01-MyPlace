import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

import { getClientIp } from "@/shared/lib/abuse/client-ip";

/** HttpOnly signed proof that Turnstile already passed this browser. */
export const HUMAN_SESSION_COOKIE = "mp_hv";
/** Readable flag so forms can hide the widget without an extra round-trip. */
export const HUMAN_SESSION_UI_COOKIE = "mp_hv_ui";

/** How long one successful Turnstile covers other forms (12 hours). */
export const HUMAN_SESSION_TTL_MS = 12 * 60 * 60 * 1_000;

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

/** `expMs.ip.signature` — IP-bound so a stolen cookie is less useful off-network. */
export function createHumanSessionToken(
  ip: string,
  nowMs = Date.now(),
): string {
  const expMs = nowMs + HUMAN_SESSION_TTL_MS;
  const payload = `${expMs}.${ip || "unknown"}`;
  return `${payload}.${signPayload(payload)}`;
}

export function verifyHumanSessionToken(
  token: string,
  ip: string,
  nowMs = Date.now(),
): boolean {
  const lastDot = token.lastIndexOf(".");
  if (lastDot <= 0) return false;

  const payload = token.slice(0, lastDot);
  const signature = token.slice(lastDot + 1);
  if (!payload || !signature) return false;

  const firstDot = payload.indexOf(".");
  if (firstDot <= 0) return false;

  const expRaw = payload.slice(0, firstDot);
  const tokenIp = payload.slice(firstDot + 1);
  if (!expRaw || !tokenIp) return false;

  const expected = signPayload(payload);
  const signatureBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);
  if (
    signatureBuffer.length !== expectedBuffer.length ||
    !timingSafeEqual(signatureBuffer, expectedBuffer)
  ) {
    return false;
  }

  const expMs = Number(expRaw);
  if (!Number.isFinite(expMs) || expMs <= nowMs) return false;

  const normalizedIp = ip || "unknown";
  return tokenIp === normalizedIp;
}

export async function hasValidHumanSession(request: Request): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(HUMAN_SESSION_COOKIE)?.value;
  if (!token) return false;
  return verifyHumanSessionToken(token, getClientIp(request));
}

export async function markHumanSession(request: Request): Promise<void> {
  const ip = getClientIp(request);
  const token = createHumanSessionToken(ip);
  const maxAgeSeconds = Math.floor(HUMAN_SESSION_TTL_MS / 1000);
  const cookieStore = await cookies();
  cookieStore.set(HUMAN_SESSION_COOKIE, token, cookieOptions(maxAgeSeconds));
  cookieStore.set(HUMAN_SESSION_UI_COOKIE, "1", uiCookieOptions(maxAgeSeconds));
}
