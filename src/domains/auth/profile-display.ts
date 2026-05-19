import {
  USER_METADATA_AVATAR_URL,
  USER_METADATA_DISPLAY_NAME,
  USER_METADATA_FIRST_NAME,
  USER_METADATA_FULL_NAME,
  USER_METADATA_LAST_NAME,
  USER_METADATA_NAME,
  USER_METADATA_PICTURE,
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

/** Resolves a metadata value to an absolute https URL when possible. */
export function resolveProfileAvatarUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";

  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }

  const base = process.env.SUPABASE_URL?.replace(/\/$/, "");
  if (!base) return "";

  if (trimmed.startsWith("/storage/")) {
    return `${base}${trimmed}`;
  }

  const objectPath = trimmed.replace(/^\/+/, "");
  if (objectPath && !objectPath.includes("://")) {
    return `${base}/storage/v1/object/public/avatars/${objectPath}`;
  }

  return "";
}

export function isUsableAvatarUrl(url: string): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function getProfileAvatarUrl(user: PublicUser): string {
  const meta = user.user_metadata;
  const candidates = [
    metaString(meta, USER_METADATA_AVATAR_URL),
    metaString(meta, USER_METADATA_PICTURE),
    metaString(meta, "avatar"),
  ];

  for (const raw of candidates) {
    const resolved = resolveProfileAvatarUrl(raw);
    if (resolved) return resolved;
  }

  return "";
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
  const name = (
    displayName ??
    (getProfileDisplayName(user) || getProfileDisplayNameValue(user))
  ).trim();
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

export function getOAuthNameFromMetadata(
  meta: Record<string, unknown> | undefined,
): string {
  if (!meta) return "";
  return (
    metaString(meta, USER_METADATA_FULL_NAME) ||
    metaString(meta, USER_METADATA_NAME)
  ).trim();
}

/** True when `value` is only the local part of `email` (legacy fallback stored as display name). */
export function isEmailLikeDisplayName(
  value: string,
  email: string | undefined,
): boolean {
  const normalized = value.trim().toLowerCase();
  if (!normalized || !email) return false;

  const normalizedEmail = email.trim().toLowerCase();
  const local = normalizedEmail.split("@")[0] ?? "";
  if (!local) return false;

  return normalized === local;
}

export function getProfileDisplayName(user: PublicUser): string {
  const display = getProfileDisplayNameValue(user).trim();
  const oauthName = getOAuthNameFromMetadata(user.user_metadata);
  const legacy = legacyFullName(user);

  if (display && !isEmailLikeDisplayName(display, user.email)) {
    return display;
  }

  if (oauthName) return oauthName;
  if (legacy) return legacy;

  const email = user.email?.trim() ?? "";
  if (email) {
    const local = email.split("@")[0] ?? "";
    if (local) return local;
    return email;
  }

  return "";
}
