import type { AuthMeResponse } from "@/domains/auth/types/auth-me-response";
import type { PublicUser } from "@/domains/auth/types/public-user";
import { ApiError, fetchAPI } from "@/shared/lib/api/fetch-api";

export async function fetchAuthMe(): Promise<AuthMeResponse> {
  try {
    const data = await fetchAPI<AuthMeResponse>("/auth/me", {
      cache: "no-store",
    });
    return {
      user: data.user,
      needsPrivacyConsent: Boolean(data.needsPrivacyConsent),
    };
  } catch (error) {
    if (error instanceof ApiError) {
      if (process.env.NODE_ENV === "development") {
        console.warn(`[auth] GET /api/auth/me returned ${error.status}`);
      }
      throw error;
    }
    if (process.env.NODE_ENV === "development") {
      console.warn("[auth] GET /api/auth/me failed:", error);
    }
    throw error;
  }
}

export type { PublicUser };
