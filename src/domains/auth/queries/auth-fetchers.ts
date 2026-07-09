import type { AuthMeResponse } from "@/domains/auth/types/auth-me-response";
import type { PublicUser } from "@/domains/auth/types/public-user";

export class AuthMeFetchError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = "AuthMeFetchError";
  }
}

export async function fetchAuthMe(): Promise<AuthMeResponse> {
  try {
    const res = await fetch("/api/auth/me", {
      credentials: "include",
      cache: "no-store",
    });
    if (!res.ok) {
      if (process.env.NODE_ENV === "development") {
        console.warn(`[auth] GET /api/auth/me returned ${res.status}`);
      }
      throw new AuthMeFetchError(`GET /api/auth/me returned ${res.status}`);
    }
    const data = (await res.json()) as AuthMeResponse;
    return {
      user: data.user,
      needsPrivacyConsent: Boolean(data.needsPrivacyConsent),
    };
  } catch (error) {
    if (error instanceof AuthMeFetchError) {
      throw error;
    }
    if (process.env.NODE_ENV === "development") {
      console.warn("[auth] GET /api/auth/me failed:", error);
    }
    throw new AuthMeFetchError("GET /api/auth/me failed", { cause: error });
  }
}

export type { PublicUser };
