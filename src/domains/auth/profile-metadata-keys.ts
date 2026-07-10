/** Keys stored in Supabase Auth `user_metadata` for dashboard profile display. */

export const USER_METADATA_DISPLAY_NAME = "display_name";
/** OAuth providers (e.g. Google) often store the name under `full_name`. */
export const USER_METADATA_FULL_NAME = "full_name";
/** Some providers use a single `name` field. */
export const USER_METADATA_NAME = "name";
/** @deprecated Legacy split name; read fallback only. */
export const USER_METADATA_FIRST_NAME = "first_name";
/** @deprecated Legacy split name; read fallback only. */
export const USER_METADATA_LAST_NAME = "last_name";
export const USER_METADATA_AVATAR_URL = "avatar_url";
/** OAuth providers (e.g. Google) may store the photo under `picture`. */
export const USER_METADATA_PICTURE = "picture";

export const AVATAR_STORAGE_BUCKET = "avatars" as const;

/** Legacy sign-up metadata key; kept in sync with profiles.role on sign-up. */
export const ACCOUNT_KIND_USER_METADATA_KEY = "account_kind";
