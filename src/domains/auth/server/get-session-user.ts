import { cookies } from "next/headers";

import { createClient } from "@/utils/supabase/server";

export async function getSessionUser() {
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) return null;
  return user;
}
