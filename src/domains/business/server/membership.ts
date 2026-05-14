import type {
  BusinessMemberRole,
  BusinessMemberRow,
  MyBusinessRow,
} from "@/domains/business/schemas/membership";
import { getSupabaseAdmin } from "@/shared/lib/supabase/supabase-server";

type MemberRowDb = {
  user_id: string;
  business_id: number;
  role: BusinessMemberRole;
  created_at: string;
};

const demoBusinessMembers: BusinessMemberRow[] = [];

function mapRow(row: MemberRowDb): BusinessMemberRow {
  return {
    userId: row.user_id,
    businessId: row.business_id,
    role: row.role,
    createdAt: row.created_at,
  };
}

export async function getMembership(
  userId: string,
  businessId: number,
): Promise<BusinessMemberRole | null> {
  const sb = getSupabaseAdmin();
  if (!sb) {
    const m = demoBusinessMembers.find(
      (x) => x.userId === userId && x.businessId === businessId,
    );
    return m?.role ?? null;
  }
  const { data, error } = await sb
    .from("business_members")
    .select("role")
    .eq("user_id", userId)
    .eq("business_id", businessId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data?.role) return null;
  return data.role as BusinessMemberRole;
}

export async function insertBusinessMember(
  userId: string,
  businessId: number,
  role: BusinessMemberRole,
): Promise<BusinessMemberRow> {
  const sb = getSupabaseAdmin();
  if (!sb) {
    const exists = demoBusinessMembers.some(
      (x) => x.userId === userId && x.businessId === businessId,
    );
    if (exists) {
      throw new Error("MEMBER_ALREADY_EXISTS");
    }
    const row: BusinessMemberRow = {
      userId,
      businessId,
      role,
      createdAt: new Date().toISOString(),
    };
    demoBusinessMembers.push(row);
    return row;
  }
  const { data, error } = await sb
    .from("business_members")
    .insert({ user_id: userId, business_id: businessId, role })
    .select("user_id, business_id, role, created_at")
    .single();
  if (error) {
    if (error.code === "23505") {
      throw new Error("MEMBER_ALREADY_EXISTS");
    }
    throw new Error(error.message);
  }
  return mapRow(data as MemberRowDb);
}

export async function listMembersForBusiness(
  businessId: number,
): Promise<BusinessMemberRow[]> {
  const sb = getSupabaseAdmin();
  if (!sb) {
    return demoBusinessMembers
      .filter((x) => x.businessId === businessId)
      .map((x) => ({ ...x }));
  }
  const { data, error } = await sb
    .from("business_members")
    .select("user_id, business_id, role, created_at")
    .eq("business_id", businessId)
    .order("created_at", { ascending: true });
  if (error) throw new Error(error.message);
  return ((data as MemberRowDb[]) ?? []).map(mapRow);
}

export async function listMyBusinesses(userId: string): Promise<MyBusinessRow[]> {
  const sb = getSupabaseAdmin();
  if (!sb) {
    const { getBusinessById } = await import("./index");
    const out: MyBusinessRow[] = [];
    for (const m of demoBusinessMembers) {
      if (m.userId !== userId) continue;
      const b = await getBusinessById(m.businessId);
      if (b) {
        out.push({
          businessId: b.id,
          slug: b.slug,
          name: b.name,
          role: m.role,
        });
      }
    }
    return out;
  }
  const { data: memberRows, error: mErr } = await sb
    .from("business_members")
    .select("business_id, role")
    .eq("user_id", userId);
  if (mErr) throw new Error(mErr.message);
  const rows = (memberRows ?? []) as { business_id: number; role: BusinessMemberRole }[];
  if (rows.length === 0) return [];
  const ids = rows.map((r) => r.business_id);
  const { data: bizRows, error: bErr } = await sb
    .from("businesses")
    .select("id, slug, name")
    .in("id", ids);
  if (bErr) throw new Error(bErr.message);
  const businesses = (bizRows ?? []) as { id: number; slug: string; name: string }[];
  return rows.map((r) => {
    const b = businesses.find((x) => x.id === r.business_id);
    return {
      businessId: r.business_id,
      slug: b?.slug ?? "",
      name: b?.name ?? "",
      role: r.role,
    };
  });
}

async function countAdmins(businessId: number): Promise<number> {
  const sb = getSupabaseAdmin();
  if (!sb) {
    return demoBusinessMembers.filter(
      (x) => x.businessId === businessId && x.role === "admin",
    ).length;
  }
  const { count, error } = await sb
    .from("business_members")
    .select("*", { count: "exact", head: true })
    .eq("business_id", businessId)
    .eq("role", "admin");
  if (error) throw new Error(error.message);
  return count ?? 0;
}

export async function updateBusinessMemberRole(
  businessId: number,
  targetUserId: string,
  role: BusinessMemberRole,
): Promise<BusinessMemberRow> {
  const existing = await getMembership(targetUserId, businessId);
  if (!existing) {
    throw new Error("MEMBER_NOT_FOUND");
  }
  if (existing === "admin" && role !== "admin") {
    const admins = await countAdmins(businessId);
    if (admins <= 1) {
      throw new Error("LAST_ADMIN");
    }
  }
  const sb = getSupabaseAdmin();
  if (!sb) {
    const idx = demoBusinessMembers.findIndex(
      (x) => x.userId === targetUserId && x.businessId === businessId,
    );
    if (idx === -1) throw new Error("MEMBER_NOT_FOUND");
    demoBusinessMembers[idx] = {
      ...demoBusinessMembers[idx]!,
      role,
    };
    return { ...demoBusinessMembers[idx]! };
  }
  const { data, error } = await sb
    .from("business_members")
    .update({ role })
    .eq("business_id", businessId)
    .eq("user_id", targetUserId)
    .select("user_id, business_id, role, created_at")
    .single();
  if (error) throw new Error(error.message);
  return mapRow(data as MemberRowDb);
}

export async function removeBusinessMember(
  businessId: number,
  targetUserId: string,
): Promise<void> {
  const existing = await getMembership(targetUserId, businessId);
  if (!existing) {
    throw new Error("MEMBER_NOT_FOUND");
  }
  if (existing === "admin") {
    const admins = await countAdmins(businessId);
    if (admins <= 1) {
      throw new Error("LAST_ADMIN");
    }
  }
  const sb = getSupabaseAdmin();
  if (!sb) {
    const idx = demoBusinessMembers.findIndex(
      (x) => x.userId === targetUserId && x.businessId === businessId,
    );
    if (idx !== -1) demoBusinessMembers.splice(idx, 1);
    return;
  }
  const { error } = await sb
    .from("business_members")
    .delete()
    .eq("business_id", businessId)
    .eq("user_id", targetUserId);
  if (error) throw new Error(error.message);
}
