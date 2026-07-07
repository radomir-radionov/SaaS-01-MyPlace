import type { UserRole } from "@/domains/auth/schemas/user-profile";

export type PublicUser = {
  id: string;
  email: string | undefined;
  user_metadata: Record<string, unknown>;
  created_at: string;
  role: UserRole;
  /** True when `app_metadata.platform_admin` is set (Supabase Dashboard only). */
  isPlatformAdmin?: boolean;
};
