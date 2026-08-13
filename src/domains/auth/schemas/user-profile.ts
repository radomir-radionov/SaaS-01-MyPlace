import { z } from "zod";

export const userRoles = ["client", "owner", "admin"] as const;
export type UserRole = (typeof userRoles)[number];
export const userRoleSchema = z.enum(userRoles);

export const profileStatuses = ["active", "banned"] as const;
export type ProfileStatus = (typeof profileStatuses)[number];
export const profileStatusSchema = z.enum(profileStatuses);

/** Internal DB profile row. */
export type UserProfile = {
  userId: string;
  role: UserRole;
  status: ProfileStatus;
  createdAt: string;
  updatedAt: string;
};

/** Sign-up maps account kind to profile role (admin is assigned manually). */
export function accountKindToUserRole(
  accountKind: "client" | "owner",
): UserRole {
  return accountKind === "owner" ? "owner" : "client";
}
