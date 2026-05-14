import { z } from "zod";

export const businessMemberRoles = ["admin", "editor", "viewer"] as const;
export type BusinessMemberRole = (typeof businessMemberRoles)[number];

export const businessMemberRoleSchema = z.enum(businessMemberRoles);

/** Roles assignable when inviting or changing a member (admin is implicit for the creator only). */
export const businessInviteMemberRoles = ["editor", "viewer"] as const;
export type BusinessInviteMemberRole =
  (typeof businessInviteMemberRoles)[number];

export const businessInviteMemberRoleSchema = z.enum(businessInviteMemberRoles);

/** viewer=0, editor=1, admin=2 */
export function businessMemberRoleRank(role: BusinessMemberRole): number {
  switch (role) {
    case "viewer":
      return 0;
    case "editor":
      return 1;
    case "admin":
      return 2;
    default: {
      const _exhaustive: never = role;
      return _exhaustive;
    }
  }
}

export function businessMemberRoleAtLeast(
  actual: BusinessMemberRole,
  minimum: BusinessMemberRole,
): boolean {
  return businessMemberRoleRank(actual) >= businessMemberRoleRank(minimum);
}

export const addBusinessMemberBodySchema = z.object({
  userId: z.string().uuid(),
});

export type AddBusinessMemberBody = z.infer<typeof addBusinessMemberBodySchema>;

export const patchBusinessMemberBodySchema = z.object({
  role: businessInviteMemberRoleSchema,
});

export type PatchBusinessMemberBody = z.infer<typeof patchBusinessMemberBodySchema>;

export type BusinessMemberRow = {
  userId: string;
  businessId: number;
  role: BusinessMemberRole;
  createdAt: string;
};

export type MyBusinessRow = {
  businessId: number;
  slug: string;
  name: string;
  role: BusinessMemberRole;
};
