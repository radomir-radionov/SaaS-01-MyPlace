import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.SUPABASE_URL;
const serviceRoleKey =
  process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.error(
    "seed-e2e-users: missing SUPABASE_URL or service role key (SUPABASE_SECRET_KEY / SUPABASE_SERVICE_ROLE_KEY).",
  );
  process.exit(1);
}

const admin = createClient(supabaseUrl, serviceRoleKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

function trimEnv(value) {
  return typeof value === "string" ? value.trim() : value;
}

const E2E_USERS = [
  {
    role: "client",
    email: trimEnv(process.env.E2E_CLIENT_EMAIL),
    password: trimEnv(process.env.E2E_CLIENT_PASSWORD),
    accountKind: "client",
  },
  {
    role: "owner",
    email: trimEnv(process.env.E2E_OWNER_EMAIL),
    password: trimEnv(process.env.E2E_OWNER_PASSWORD),
    accountKind: "owner",
  },
];

async function findUserByEmail(email) {
  let page = 1;
  const perPage = 200;

  while (true) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage });
    if (error) {
      throw new Error(`listUsers failed: ${error.message}`);
    }

    const match = data.users.find(
      (user) => user.email?.toLowerCase() === email.toLowerCase(),
    );
    if (match) return match;

    if (data.users.length < perPage) return null;
    page += 1;
  }
}

async function upsertProfile(userId, role) {
  const { error } = await admin.from("profiles").upsert(
    {
      user_id: userId,
      role,
      subscription_tier: "free",
      privacy_policy_version: "2026-07-08",
      privacy_consented_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" },
  );

  if (error) {
    throw new Error(`profiles upsert failed for ${role}: ${error.message}`);
  }
}

async function ensureE2eUser({ role, email, password, accountKind }) {
  if (!email || !password) {
    throw new Error(`Missing E2E credentials for ${role}`);
  }

  const existing = await findUserByEmail(email);

  if (existing) {
    const { data, error } = await admin.auth.admin.updateUserById(existing.id, {
      password,
      email_confirm: true,
      user_metadata: {
        ...existing.user_metadata,
        account_kind: accountKind,
      },
    });
    if (error) {
      throw new Error(`updateUserById failed for ${email}: ${error.message}`);
    }
    await upsertProfile(data.user.id, role);
    console.log(`Updated E2E ${role} user: ${email}`);
    return;
  }

  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { account_kind: accountKind },
  });
  if (error) {
    throw new Error(`createUser failed for ${email}: ${error.message}`);
  }

  await upsertProfile(data.user.id, role);
  console.log(`Created E2E ${role} user: ${email}`);
}

for (const user of E2E_USERS) {
  await ensureE2eUser(user);
}

console.log("E2E user seed complete.");
