import type { BusinessInviteMemberRole } from "@/domains/business/schemas/membership";
import { getSupabaseAdmin } from "@/shared/lib/supabase/supabase-server";

/** Stored on `auth.users.raw_user_metadata` at email sign-up; used when an owner adds this user to a business. */
export const DEFAULT_BUSINESS_MEMBER_ROLE_USER_METADATA_KEY =
  "default_business_member_role";

export async function getInviteMemberRoleForUser(
  userId: string,
): Promise<BusinessInviteMemberRole> {
  const sb = getSupabaseAdmin();
  if (!sb) {
    return "editor";
  }
  const { data, error } = await sb.auth.admin.getUserById(userId);
  if (error || !data.user) {
    return "editor";
  }
  const v =
    data.user.user_metadata?.[DEFAULT_BUSINESS_MEMBER_ROLE_USER_METADATA_KEY];
  return v === "viewer" || v === "editor" ? v : "editor";
}
