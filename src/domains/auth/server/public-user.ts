import type { User } from "@supabase/supabase-js";

export function toPublicUser(user: User) {
  return {
    id: user.id,
    email: user.email,
    user_metadata: user.user_metadata ?? {},
    created_at: user.created_at,
  };
}
