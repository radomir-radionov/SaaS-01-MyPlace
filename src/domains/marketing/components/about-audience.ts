import type { UserRole } from "@/domains/auth/schemas/user-profile";

export type AboutAudience = "owner" | "client";

export const DEFAULT_ABOUT_AUDIENCE: AboutAudience = "client";

/** Default About audience tab from the signed-in user's role (guests → client). */
export function resolveDefaultAboutAudience(role: UserRole): AboutAudience {
  return role === "owner" ? "owner" : "client";
}
