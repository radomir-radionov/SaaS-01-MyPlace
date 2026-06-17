import type { PublicUser } from "@/domains/auth/types/public-user";

export async function fetchAuthMe(): Promise<PublicUser | null> {
  try {
    const res = await fetch("/api/auth/me", {
      credentials: "include",
      cache: "no-store",
    });
    if (!res.ok) {
      if (process.env.NODE_ENV === "development") {
        console.warn(`[auth] GET /api/auth/me returned ${res.status}`);
      }
      return null;
    }
    const data = (await res.json()) as { user: PublicUser | null };
    return data.user;
  } catch (error) {
    if (process.env.NODE_ENV === "development") {
      console.warn("[auth] GET /api/auth/me failed:", error);
    }
    return null;
  }
}
