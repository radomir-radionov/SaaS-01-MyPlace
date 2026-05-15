import {
  USER_METADATA_AVATAR_URL,
  USER_METADATA_DISPLAY_NAME,
  USER_METADATA_FIRST_NAME,
  USER_METADATA_LAST_NAME,
} from "@/domains/auth/profile-metadata-keys";
import type { PublicUser } from "@/domains/auth/types/public-user";

function metaString(
  meta: Record<string, unknown> | undefined,
  key: string,
): string {
  if (!meta) return "";
  const v = meta[key];
  return typeof v === "string" ? v : "";
}

export function getProfileDisplayNameValue(user: PublicUser): string {
  return metaString(user.user_metadata, USER_METADATA_DISPLAY_NAME);
}

/** @deprecated Legacy; read fallback only. */
export function getProfileFirstName(user: PublicUser): string {
  return metaString(user.user_metadata, USER_METADATA_FIRST_NAME);
}

/** @deprecated Legacy; read fallback only. */
export function getProfileLastName(user: PublicUser): string {
  return metaString(user.user_metadata, USER_METADATA_LAST_NAME);
}

export function getProfileAvatarUrl(user: PublicUser): string {
  return metaString(user.user_metadata, USER_METADATA_AVATAR_URL);
}

function legacyFullName(user: PublicUser): string {
  const first = getProfileFirstName(user).trim();
  const last = getProfileLastName(user).trim();
  return [first, last].filter(Boolean).join(" ");
}

function initialsFromDisplayName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    const a = parts[0]!.charAt(0);
    const b = parts[parts.length - 1]!.charAt(0);
    if (a && b) return (a + b).toUpperCase();
  }
  const compact = name.trim();
  if (compact.length >= 2) return compact.slice(0, 2).toUpperCase();
  if (compact.length === 1) return compact.toUpperCase();
  return "";
}

export function getProfileInitials(
  user: PublicUser,
  displayName?: string,
): string {
  const name = (displayName ?? getProfileDisplayNameValue(user)).trim();
  const fromDisplay = initialsFromDisplayName(name);
  if (fromDisplay) return fromDisplay;

  const first = getProfileFirstName(user).trim();
  const last = getProfileLastName(user).trim();
  const a = first.charAt(0);
  const b = last.charAt(0);
  if (a && b) return (a + b).toUpperCase();
  if (a) return a.toUpperCase();
  if (b) return b.toUpperCase();

  const e = user.email?.trim().charAt(0);
  return e ? e.toUpperCase() : "?";
}

export function getProfileDisplayName(user: PublicUser): string {
  const display = getProfileDisplayNameValue(user).trim();
  if (display) return display;

  const legacy = legacyFullName(user);
  if (legacy) return legacy;

  if (user.email) {
    const local = user.email.split("@")[0]?.trim();
    if (local) return local;
  }
  return "?";
}
