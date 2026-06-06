import { createClient } from "@supabase/supabase-js";

async function canSignIn(supabase, email, password) {
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    console.error(
      `Sign-in failed for ${email}: ${error.message} (check E2E_* secrets match this Supabase project, or run node scripts/seed-e2e-users.mjs)`,
    );
    return false;
  }
  await supabase.auth.signOut();
  return true;
}

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_PUBLISHABLE_KEY,
  { auth: { persistSession: false, autoRefreshToken: false } },
);

const trim = (value) => (typeof value === "string" ? value.trim() : value);

const checks = [
  ["client", trim(process.env.E2E_CLIENT_EMAIL), trim(process.env.E2E_CLIENT_PASSWORD)],
  ["owner", trim(process.env.E2E_OWNER_EMAIL), trim(process.env.E2E_OWNER_PASSWORD)],
];

for (const [role, email, password] of checks) {
  if (!(await canSignIn(supabase, email, password))) {
    console.error(`E2E ${role} credentials could not sign in.`);
    process.exit(1);
  }
}

console.log("E2E auth verify passed.");
