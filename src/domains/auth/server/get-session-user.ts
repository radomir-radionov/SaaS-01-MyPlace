import { cache } from "react";
import { cookies } from "next/headers";

import {
  createClient,
  isSupabaseAuthConfigured,
} from "@/shared/lib/supabase/auth/server";

export const getSessionUser = cache(async () => {
  if (!isSupabaseAuthConfigured()) return null;

  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) return null;
  return user;
});
