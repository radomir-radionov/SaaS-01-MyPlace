import {
  type Business,
  type InsertBusiness,
  type Service,
  type InsertService,
  type Good,
  type InsertGood,
  type SocialLink,
  type Review,
  type ReviewPublic,
  type CreateReviewBody,
  type ReviewSort,
  type CatalogSearchResponse,
  type CatalogSearchServiceHit,
  type CatalogSearchGoodHit,
  toBusinessPublic,
} from "@/domains/business/schemas";
import { getSupabaseAdmin } from "@/shared/lib/supabase/supabase-server";
import {
  DEMO_CAFE_GOODS,
  DEMO_CAFE_SERVICES,
} from "@/domains/business/demo-cafe-catalog";
import {
  applyDemoCafeGoodImage,
  applyDemoCafeServiceImage,
  DEMO_CAFE_MEDIA,
} from "@/domains/business/demo-cafe-media";

function parseSocialLinks(v: unknown): SocialLink[] | null {
  if (v == null) return null;
  if (!Array.isArray(v)) return null;
  const out: SocialLink[] = [];
  for (const item of v) {
    if (item && typeof item === "object" && "name" in item && "url" in item) {
      out.push({ name: String(item.name), url: String(item.url) });
    }
  }
  return out.length ? out : null;
}

type BusinessRow = {
  id: number;
  slug: string;
  name: string;
  email: string;
  password: string;
  description: string;
  category: string;
  address: string;
  phone: string;
  business_hours: string | null;
  logo: string | null;
  banner: string | null;
  instagram: string | null;
  telegram: string | null;
  social_links: unknown;
};

function mapBusiness(row: BusinessRow): Business {
  return applyDemoSocialDefaults({
    id: row.id,
    slug: row.slug,
    name: row.name,
    email: row.email,
    password: row.password,
    description: row.description,
    category: row.category,
    address: row.address,
    phone: row.phone,
    businessHours: row.business_hours,
    logo: row.logo,
    banner: row.banner,
    instagram: row.instagram,
    telegram: row.telegram,
    socialLinks: parseSocialLinks(row.social_links),
  });
}

/** Fills missing profile/social media for demo-cafe when DB rows predate seeds. */
function applyDemoSocialDefaults(business: Business): Business {
  if (business.slug !== "demo-cafe") return business;
  return {
    ...business,
    logo: business.logo ?? DEMO_CAFE_MEDIA.logo,
    banner: business.banner ?? DEMO_CAFE_MEDIA.banner,
    instagram: business.instagram ?? DEMO_CAFE_MEDIA.instagram,
    telegram: business.telegram ?? DEMO_CAFE_MEDIA.telegram,
    socialLinks: business.socialLinks?.length
      ? business.socialLinks
      : [...DEMO_CAFE_MEDIA.socialLinks],
  };
}

async function resolveBusinessSlug(
  businessId: number,
): Promise<string | undefined> {
  const sb = getSupabaseAdmin();
  if (!sb) {
    return demoBusinesses.find((b) => b.id === businessId)?.slug;
  }
  const { data, error } = await sb
    .from("businesses")
    .select("slug")
    .eq("id", businessId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data?.slug as string | undefined;
}

type ServiceRow = {
  id: number;
  business_id: number;
  name: string;
  description: string;
  duration: number;
  price: string | number;
  category: string | null;
  image: string | null;
  active: boolean;
  average_rating?: string | number | null;
  review_count?: number | null;
};

function mapService(row: ServiceRow): Service {
  const reviewCount = row.review_count ?? 0;
  const rawAvg = row.average_rating;
  const averageRating =
    rawAvg != null && reviewCount > 0 ? Number(rawAvg) : null;
  return {
    id: row.id,
    businessId: row.business_id,
    name: row.name,
    description: row.description,
    duration: row.duration,
    price: String(row.price),
    category: row.category,
    image: row.image,
    active: row.active,
    averageRating,
    reviewCount,
  };
}

type GoodRow = {
  id: number;
  business_id: number;
  name: string;
  description: string;
  price: string | number;
  category: string | null;
  image: string | null;
  active: boolean;
  average_rating?: string | number | null;
  review_count?: number | null;
};

function mapGood(row: GoodRow): Good {
  const reviewCount = row.review_count ?? 0;
  const rawAvg = row.average_rating;
  const averageRating =
    rawAvg != null && reviewCount > 0 ? Number(rawAvg) : null;
  return {
    id: row.id,
    businessId: row.business_id,
    name: row.name,
    description: row.description,
    price: String(row.price),
    category: row.category,
    image: row.image,
    active: row.active,
    averageRating,
    reviewCount,
  };
}

type ReviewRow = {
  id: number;
  business_id: number;
  rating: number;
  comment: string;
  author_name: string | null;
  submitter_fingerprint: string;
  created_at: string;
};

function mapReview(row: ReviewRow): Review {
  return {
    id: row.id,
    businessId: row.business_id,
    rating: row.rating,
    comment: row.comment,
    authorName: row.author_name,
    submitterFingerprint: row.submitter_fingerprint,
    createdAt: new Date(row.created_at),
  };
}

function priceToDecimalInput(
  v: string | number | undefined,
): string | undefined {
  if (v === undefined) return undefined;
  return typeof v === "string" ? v : String(v);
}

function normalizeSocialLinks(v: unknown): SocialLink[] | null | undefined {
  if (v == null) return v === null ? null : undefined;
  if (!Array.isArray(v)) return undefined;
  const out: SocialLink[] = [];
  for (const item of v) {
    if (item && typeof item === "object" && "name" in item && "url" in item) {
      out.push({ name: String(item.name), url: String(item.url) });
    }
  }
  return out.length ? out : undefined;
}

const demoBusinesses: Business[] = [];

demoBusinesses.push({
  id: 1,
  slug: "demo-cafe",
  name: "Demo Cafe",
  email: "cafe@example.test",
  password: "demo-password",
  description:
    "Small-batch roasting with a focus on ethical sourcing and a calm neighborhood spot for espresso, lunch, and remote work.",
  category: "Boutique Cafe",
  address: "123 Main St, Artisan Lane",
  phone: "+1 555-0100",
  businessHours: "Mon–Fri 7:00–18:00",
  logo: DEMO_CAFE_MEDIA.logo,
  banner: DEMO_CAFE_MEDIA.banner,
  instagram: DEMO_CAFE_MEDIA.instagram,
  telegram: DEMO_CAFE_MEDIA.telegram,
  socialLinks: [...DEMO_CAFE_MEDIA.socialLinks] satisfies SocialLink[],
} as Business);

const demoServices: Service[] = DEMO_CAFE_SERVICES.map((seed, index) =>
  applyDemoCafeServiceImage("demo-cafe", {
    id: index + 1,
    businessId: 1,
    name: seed.name,
    description: seed.description,
    duration: seed.duration,
    price: seed.price,
    category: seed.category,
    image: null,
    active: true,
    averageRating: seed.averageRating ?? null,
    reviewCount: seed.reviewCount ?? 0,
  }),
);

const demoReviews: Review[] = [
  {
    id: 1,
    businessId: 1,
    rating: 5,
    comment:
      "Wonderful experience from start to finish. The team was professional and the space is spotless.",
    authorName: "Alex M.",
    submitterFingerprint: "demo-fp-1",
    createdAt: new Date(Date.now() - 5 * 86400000),
  },
  {
    id: 2,
    businessId: 1,
    rating: 4,
    comment:
      "Very happy with my visit. Only minor wait at peak time — still worth it.",
    authorName: "Sam",
    submitterFingerprint: "demo-fp-2",
    createdAt: new Date(Date.now() - 2 * 86400000),
  },
  {
    id: 3,
    businessId: 1,
    rating: 5,
    comment: "Highly recommend. Fair prices and great attention to detail.",
    authorName: null,
    submitterFingerprint: "demo-fp-3",
    createdAt: new Date(Date.now() - 86400000),
  },
];

const demoGoods: Good[] = DEMO_CAFE_GOODS.map((seed, index) =>
  applyDemoCafeGoodImage("demo-cafe", {
    id: index + 1,
    businessId: 1,
    name: seed.name,
    description: seed.description,
    price: seed.price,
    category: seed.category,
    image: null,
    active: true,
    averageRating: seed.averageRating ?? null,
    reviewCount: seed.reviewCount ?? 0,
  }),
);

let loggedCatalogGrantMissing = false;

function warnCatalogGrantMissingOnce(): void {
  if (loggedCatalogGrantMissing) return;
  loggedCatalogGrantMissing = true;
  console.warn(
    "[business] Supabase permission denied on catalog tables. " +
      "Run `supabase db push` or execute " +
      "supabase/migrations/20260512130000_grant_api_public_business_catalog.sql " +
      "in the SQL editor. Using in-memory demo until then.",
  );
}

function isCatalogTablePermissionDenied(message: string): boolean {
  return message.includes("permission denied for table");
}

export async function createBusiness(
  business: InsertBusiness,
  ownerUserId?: string,
): Promise<Business> {
  const sb = getSupabaseAdmin();
  if (!sb) {
    const nextId = demoBusinesses.length
      ? demoBusinesses[demoBusinesses.length - 1]!.id + 1
      : 1;
    const created: Business = {
      id: nextId,
      slug: business.slug,
      name: business.name,
      email: business.email,
      password: business.password,
      description: business.description,
      category: business.category,
      address: business.address,
      phone: business.phone,
      businessHours: business.businessHours ?? null,
      logo: business.logo ?? null,
      banner: business.banner ?? null,
      instagram: business.instagram ?? null,
      telegram: business.telegram ?? null,
      socialLinks:
        business.socialLinks && Array.isArray(business.socialLinks)
          ? (business.socialLinks as SocialLink[]).slice()
          : null,
    };
    demoBusinesses.push(created);
    if (ownerUserId) {
      const { setDemoBusinessOwner } = await import("./ownership");
      setDemoBusinessOwner(created.id, ownerUserId);
    }
    return created;
  }
  const { data, error } = await sb
    .from("businesses")
    .insert({
      slug: business.slug,
      name: business.name,
      email: business.email,
      password: business.password,
      description: business.description,
      category: business.category,
      address: business.address,
      phone: business.phone,
      business_hours: business.businessHours ?? null,
      logo: business.logo ?? null,
      banner: business.banner ?? null,
      instagram: business.instagram ?? null,
      telegram: business.telegram ?? null,
      social_links: business.socialLinks ?? null,
      owner_user_id: ownerUserId ?? null,
    })
    .select()
    .single();
  if (error) throw new Error(error.message);
  return mapBusiness(data as BusinessRow);
}

export async function getBusinessBySlug(
  slug: string,
): Promise<Business | undefined> {
  const sb = getSupabaseAdmin();
  if (!sb) {
    return demoBusinesses.find((b) => b.slug === slug);
  }
  const { data, error } = await sb
    .from("businesses")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();
  if (error) {
    if (isCatalogTablePermissionDenied(error.message)) {
      warnCatalogGrantMissingOnce();
      return demoBusinesses.find((b) => b.slug === slug);
    }
    throw new Error(error.message);
  }
  return data ? mapBusiness(data as BusinessRow) : undefined;
}

export async function getBusinessById(
  id: number,
): Promise<Business | undefined> {
  const sb = getSupabaseAdmin();
  if (!sb) {
    return demoBusinesses.find((b) => b.id === id);
  }
  const { data, error } = await sb
    .from("businesses")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) {
    if (isCatalogTablePermissionDenied(error.message)) {
      warnCatalogGrantMissingOnce();
      return demoBusinesses.find((b) => b.id === id);
    }
    throw new Error(error.message);
  }
  return data ? mapBusiness(data as BusinessRow) : undefined;
}

export async function updateBusiness(
  id: number,
  updates: Partial<InsertBusiness>,
): Promise<Business> {
  const sb = getSupabaseAdmin();
  if (!sb) {
    const index = demoBusinesses.findIndex((b) => b.id === id);
    if (index === -1) {
      throw new Error("Business not found");
    }
    const normalized =
      "socialLinks" in updates
        ? {
            ...updates,
            socialLinks: normalizeSocialLinks(updates.socialLinks) ?? undefined,
          }
        : updates;
    demoBusinesses[index] = {
      ...demoBusinesses[index]!,
      ...normalized,
    } as Business;
    return demoBusinesses[index]!;
  }
  const row: Record<string, unknown> = {};
  if (updates.slug !== undefined) row.slug = updates.slug;
  if (updates.name !== undefined) row.name = updates.name;
  if (updates.email !== undefined) row.email = updates.email;
  if (updates.password !== undefined) row.password = updates.password;
  if (updates.description !== undefined) row.description = updates.description;
  if (updates.category !== undefined) row.category = updates.category;
  if (updates.address !== undefined) row.address = updates.address;
  if (updates.phone !== undefined) row.phone = updates.phone;
  if (updates.businessHours !== undefined) {
    row.business_hours = updates.businessHours;
  }
  if (updates.logo !== undefined) row.logo = updates.logo;
  if (updates.banner !== undefined) row.banner = updates.banner;
  if (updates.instagram !== undefined) row.instagram = updates.instagram;
  if (updates.telegram !== undefined) row.telegram = updates.telegram;
  if ("socialLinks" in updates && updates.socialLinks !== undefined) {
    if (updates.socialLinks === null) {
      row.social_links = null;
    } else {
      const n = normalizeSocialLinks(updates.socialLinks);
      if (n !== undefined) row.social_links = n;
    }
  }
  const { data, error } = await sb
    .from("businesses")
    .update(row)
    .eq("id", id)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return mapBusiness(data as BusinessRow);
}

export async function createService(service: InsertService): Promise<Service> {
  const sb = getSupabaseAdmin();
  if (!sb) {
    const nextId = demoServices.length
      ? demoServices[demoServices.length - 1]!.id + 1
      : 1;
    const priceStr =
      typeof service.price === "number"
        ? String(service.price)
        : service.price;
    const created: Service = {
      id: nextId,
      businessId: service.businessId,
      name: service.name,
      description: service.description,
      duration: service.duration,
      price: priceStr,
      category: service.category ?? null,
      image: service.image ?? null,
      active: service.active ?? true,
      averageRating: null,
      reviewCount: 0,
    };
    demoServices.push(created);
    return created;
  }
  const { data, error } = await sb
    .from("services")
    .insert({
      business_id: service.businessId,
      name: service.name,
      description: service.description,
      duration: service.duration,
      price: priceToDecimalInput(service.price)!,
      category: service.category ?? null,
      image: service.image ?? null,
      active: service.active ?? true,
    })
    .select()
    .single();
  if (error) throw new Error(error.message);
  return mapService(data as ServiceRow);
}

export async function getServicesByBusinessId(
  businessId: number,
): Promise<Service[]> {
  const sb = getSupabaseAdmin();
  if (!sb) {
    return demoServices.filter((s) => s.businessId === businessId && s.active);
  }
  const { data, error } = await sb
    .from("services")
    .select("*")
    .eq("business_id", businessId);
  if (error) {
    if (isCatalogTablePermissionDenied(error.message)) {
      warnCatalogGrantMissingOnce();
      return demoServices.filter(
        (s) => s.businessId === businessId && s.active,
      );
    }
    throw new Error(error.message);
  }
  const slug = await resolveBusinessSlug(businessId);
  return (data as ServiceRow[])
    .map(mapService)
    .map((s) => applyDemoCafeServiceImage(slug, s));
}

export async function getServiceById(id: number): Promise<Service | undefined> {
  const sb = getSupabaseAdmin();
  if (!sb) {
    return demoServices.find((s) => s.id === id);
  }
  const { data, error } = await sb
    .from("services")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) {
    if (isCatalogTablePermissionDenied(error.message)) {
      warnCatalogGrantMissingOnce();
      return demoServices.find((s) => s.id === id);
    }
    throw new Error(error.message);
  }
  return data ? mapService(data as ServiceRow) : undefined;
}

export async function updateService(
  id: number,
  updates: Partial<InsertService>,
): Promise<Service> {
  const sb = getSupabaseAdmin();
  if (!sb) {
    const index = demoServices.findIndex((s) => s.id === id);
    if (index === -1) {
      throw new Error("Service not found");
    }
    const prev = demoServices[index]!;
    const { price: nextPrice, ...restUpd } = updates;
    const merged: Service = {
      ...prev,
      ...restUpd,
      price:
        nextPrice !== undefined
          ? typeof nextPrice === "number"
            ? String(nextPrice)
            : nextPrice
          : prev.price,
    };
    demoServices[index] = merged;
    return merged;
  }
  const row: Record<string, unknown> = {};
  if (updates.businessId !== undefined) row.business_id = updates.businessId;
  if (updates.name !== undefined) row.name = updates.name;
  if (updates.description !== undefined) row.description = updates.description;
  if (updates.duration !== undefined) row.duration = updates.duration;
  if (updates.price !== undefined) {
    row.price = priceToDecimalInput(updates.price);
  }
  if (updates.category !== undefined) row.category = updates.category;
  if (updates.image !== undefined) row.image = updates.image;
  if (updates.active !== undefined) row.active = updates.active;
  const { data, error } = await sb
    .from("services")
    .update(row)
    .eq("id", id)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return mapService(data as ServiceRow);
}

export async function deleteService(id: number): Promise<void> {
  const sb = getSupabaseAdmin();
  if (!sb) {
    const index = demoServices.findIndex((s) => s.id === id);
    if (index !== -1) {
      demoServices.splice(index, 1);
    }
    return;
  }
  const { error } = await sb.from("services").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

export async function createGood(good: InsertGood): Promise<Good> {
  const sb = getSupabaseAdmin();
  if (!sb) {
    const nextId = demoGoods.length
      ? demoGoods[demoGoods.length - 1]!.id + 1
      : 1;
    const priceStr =
      typeof good.price === "number" ? String(good.price) : good.price;
    const created: Good = {
      id: nextId,
      businessId: good.businessId,
      name: good.name,
      description: good.description,
      price: priceStr,
      category: good.category ?? null,
      image: good.image ?? null,
      active: good.active ?? true,
      averageRating: null,
      reviewCount: 0,
    };
    demoGoods.push(created);
    return created;
  }
  const { data, error } = await sb
    .from("goods")
    .insert({
      business_id: good.businessId,
      name: good.name,
      description: good.description,
      price: priceToDecimalInput(good.price)!,
      category: good.category ?? null,
      image: good.image ?? null,
      active: good.active ?? true,
    })
    .select()
    .single();
  if (error) throw new Error(error.message);
  return mapGood(data as GoodRow);
}

export async function getGoodsByBusinessId(
  businessId: number,
): Promise<Good[]> {
  const sb = getSupabaseAdmin();
  if (!sb) {
    return demoGoods.filter((g) => g.businessId === businessId && g.active);
  }
  const { data, error } = await sb
    .from("goods")
    .select("*")
    .eq("business_id", businessId);
  if (error) {
    if (isCatalogTablePermissionDenied(error.message)) {
      warnCatalogGrantMissingOnce();
      return demoGoods.filter((g) => g.businessId === businessId && g.active);
    }
    throw new Error(error.message);
  }
  const slug = await resolveBusinessSlug(businessId);
  return (data as GoodRow[])
    .map(mapGood)
    .map((g) => applyDemoCafeGoodImage(slug, g));
}

const CATALOG_SEARCH_LIMIT = 20;

function escapeIlikePattern(raw: string): string {
  return raw.replace(/\\/g, "\\\\").replace(/%/g, "\\%").replace(/_/g, "\\_");
}

function searchPublicCatalogDemo(trimmedQuery: string): CatalogSearchResponse {
  const q = trimmedQuery.toLowerCase();
  const fieldMatch = (v: string | null | undefined) =>
    (v ?? "").toLowerCase().includes(q);

  const businesses = demoBusinesses
    .filter(
      (b) =>
        fieldMatch(b.name) ||
        fieldMatch(b.slug) ||
        fieldMatch(b.description) ||
        fieldMatch(b.category),
    )
    .slice(0, CATALOG_SEARCH_LIMIT)
    .map((b) => toBusinessPublic(b));

  const services: CatalogSearchServiceHit[] = [];
  for (const s of demoServices) {
    if (!s.active) continue;
    if (
      !fieldMatch(s.name) &&
      !fieldMatch(s.description) &&
      !fieldMatch(s.category)
    ) {
      continue;
    }
    const b = demoBusinesses.find((x) => x.id === s.businessId);
    if (!b) continue;
    services.push({
      service: {
        id: s.id,
        name: s.name,
        description: s.description,
        duration: s.duration,
        price: s.price,
        category: s.category,
        image: s.image,
      },
      business: { slug: b.slug, name: b.name, logo: b.logo },
    });
    if (services.length >= CATALOG_SEARCH_LIMIT) break;
  }

  const goods: CatalogSearchGoodHit[] = [];
  for (const g of demoGoods) {
    if (!g.active) continue;
    if (
      !fieldMatch(g.name) &&
      !fieldMatch(g.description) &&
      !fieldMatch(g.category)
    ) {
      continue;
    }
    const b = demoBusinesses.find((x) => x.id === g.businessId);
    if (!b) continue;
    goods.push({
      good: {
        id: g.id,
        name: g.name,
        description: g.description,
        price: g.price,
        category: g.category,
        image: g.image,
      },
      business: { slug: b.slug, name: b.name, logo: b.logo },
    });
    if (goods.length >= CATALOG_SEARCH_LIMIT) break;
  }

  return { businesses, services, goods };
}

export async function searchPublicCatalog(
  query: string,
): Promise<CatalogSearchResponse> {
  const trimmed = query.trim();
  const sb = getSupabaseAdmin();
  if (!sb) {
    return searchPublicCatalogDemo(trimmed);
  }

  const pat = `%${escapeIlikePattern(trimmed)}%`;
  const orBusiness = `name.ilike.${pat},slug.ilike.${pat},description.ilike.${pat},category.ilike.${pat}`;
  const orItem = `name.ilike.${pat},description.ilike.${pat},category.ilike.${pat}`;

  try {
    const { data: bRows, error: bErr } = await sb
      .from("businesses")
      .select("*")
      .or(orBusiness)
      .limit(CATALOG_SEARCH_LIMIT);
    if (bErr) throw new Error(bErr.message);
    const businesses = (bRows as BusinessRow[] | null)?.map((row) =>
      toBusinessPublic(mapBusiness(row)),
    ) ?? [];

    const { data: sRows, error: sErr } = await sb
      .from("services")
      .select(
        "id, business_id, name, description, duration, price, category, image, active, businesses!inner(slug, name, logo)",
      )
      .eq("active", true)
      .or(orItem)
      .limit(CATALOG_SEARCH_LIMIT);
    if (sErr) throw new Error(sErr.message);

    type ServiceSearchRow = ServiceRow & {
      businesses:
        | { slug: string; name: string; logo: string | null }
        | { slug: string; name: string; logo: string | null }[];
    };

    function embedBusiness(
      v:
        | { slug: string; name: string; logo: string | null }
        | { slug: string; name: string; logo: string | null }[]
        | null
        | undefined,
    ): { slug: string; name: string; logo: string | null } | undefined {
      if (v == null) return undefined;
      return Array.isArray(v) ? v[0] : v;
    }

    const services: CatalogSearchServiceHit[] = [];
    for (const raw of (sRows as ServiceSearchRow[] | null) ?? []) {
      const s = mapService(raw);
      const biz = embedBusiness(raw.businesses);
      if (!biz) continue;
      services.push({
        service: {
          id: s.id,
          name: s.name,
          description: s.description,
          duration: s.duration,
          price: s.price,
          category: s.category,
          image: s.image,
        },
        business: {
          slug: biz.slug,
          name: biz.name,
          logo: biz.logo,
        },
      });
    }

    const { data: gRows, error: gErr } = await sb
      .from("goods")
      .select(
        "id, business_id, name, description, price, category, image, active, businesses!inner(slug, name, logo)",
      )
      .eq("active", true)
      .or(orItem)
      .limit(CATALOG_SEARCH_LIMIT);
    if (gErr) throw new Error(gErr.message);

    type GoodSearchRow = GoodRow & {
      businesses:
        | { slug: string; name: string; logo: string | null }
        | { slug: string; name: string; logo: string | null }[];
    };
    const goods: CatalogSearchGoodHit[] = [];
    for (const raw of (gRows as GoodSearchRow[] | null) ?? []) {
      const g = mapGood(raw);
      const biz = embedBusiness(raw.businesses);
      if (!biz) continue;
      goods.push({
        good: {
          id: g.id,
          name: g.name,
          description: g.description,
          price: g.price,
          category: g.category,
          image: g.image,
        },
        business: {
          slug: biz.slug,
          name: biz.name,
          logo: biz.logo,
        },
      });
    }

    return { businesses, services, goods };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    if (isCatalogTablePermissionDenied(msg)) {
      warnCatalogGrantMissingOnce();
      return searchPublicCatalogDemo(trimmed);
    }
    throw e;
  }
}

const DUPLICATE_REVIEW_ERROR = "DUPLICATE_REVIEW_WITHIN_WINDOW";

function toPublicReview(row: Review): ReviewPublic {
  const { submitterFingerprint: _fp, ...rest } = row;
  return rest;
}

function sortDemoReviews(list: Review[], sort: ReviewSort): Review[] {
  const copy = [...list];
  if (sort === "highest") {
    copy.sort(
      (a, b) =>
        b.rating - a.rating || b.createdAt.getTime() - a.createdAt.getTime(),
    );
  } else if (sort === "lowest") {
    copy.sort(
      (a, b) =>
        a.rating - b.rating || b.createdAt.getTime() - a.createdAt.getTime(),
    );
  } else {
    copy.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }
  return copy;
}

export async function getReviewStats(
  businessId: number,
): Promise<{ averageRating: number | null; totalCount: number }> {
  const sb = getSupabaseAdmin();
  if (!sb) {
    const list = demoReviews.filter((r) => r.businessId === businessId);
    if (list.length === 0) {
      return { averageRating: null, totalCount: 0 };
    }
    const sum = list.reduce((acc, r) => acc + r.rating, 0);
    return {
      averageRating: sum / list.length,
      totalCount: list.length,
    };
  }
  const { data, error, count } = await sb
    .from("reviews")
    .select("rating", { count: "exact" })
    .eq("business_id", businessId);
  if (error) {
    if (isCatalogTablePermissionDenied(error.message)) {
      warnCatalogGrantMissingOnce();
      const list = demoReviews.filter((r) => r.businessId === businessId);
      if (list.length === 0) {
        return { averageRating: null, totalCount: 0 };
      }
      const sum = list.reduce((acc, r) => acc + r.rating, 0);
      return {
        averageRating: sum / list.length,
        totalCount: list.length,
      };
    }
    throw new Error(error.message);
  }
  const total = count ?? 0;
  if (!data?.length || total === 0) {
    return { averageRating: null, totalCount: total };
  }
  const sum = data.reduce((acc, r) => acc + Number(r.rating), 0);
  return {
    averageRating: sum / data.length,
    totalCount: total,
  };
}

export async function getReviewsForBusiness(
  businessId: number,
  options: { sort: ReviewSort; limit: number; offset: number },
): Promise<ReviewPublic[]> {
  const { sort, limit, offset } = options;
  const sb = getSupabaseAdmin();
  if (!sb) {
    const list = demoReviews.filter((r) => r.businessId === businessId);
    const sorted = sortDemoReviews(list, sort);
    return sorted.slice(offset, offset + limit).map(toPublicReview);
  }
  let q = sb.from("reviews").select("*").eq("business_id", businessId);
  if (sort === "highest") {
    q = q.order("rating", { ascending: false }).order("created_at", {
      ascending: false,
    });
  } else if (sort === "lowest") {
    q = q.order("rating", { ascending: true }).order("created_at", {
      ascending: false,
    });
  } else {
    q = q.order("created_at", { ascending: false });
  }
  const { data, error } = await q.range(offset, offset + limit - 1);
  if (error) {
    if (isCatalogTablePermissionDenied(error.message)) {
      warnCatalogGrantMissingOnce();
      const list = demoReviews.filter((r) => r.businessId === businessId);
      const sorted = sortDemoReviews(list, sort);
      return sorted.slice(offset, offset + limit).map(toPublicReview);
    }
    throw new Error(error.message);
  }
  return ((data as ReviewRow[]) ?? []).map((r) => toPublicReview(mapReview(r)));
}

async function hasRecentReviewFromFingerprint(
  businessId: number,
  fingerprint: string,
  windowMs: number,
): Promise<boolean> {
  const since = new Date(Date.now() - windowMs);
  const sb = getSupabaseAdmin();
  if (!sb) {
    return demoReviews.some(
      (r) =>
        r.businessId === businessId &&
        r.submitterFingerprint === fingerprint &&
        r.createdAt >= since,
    );
  }
  const { data, error } = await sb
    .from("reviews")
    .select("id")
    .eq("business_id", businessId)
    .eq("submitter_fingerprint", fingerprint)
    .gte("created_at", since.toISOString())
    .limit(1)
    .maybeSingle();
  if (error) {
    if (isCatalogTablePermissionDenied(error.message)) {
      warnCatalogGrantMissingOnce();
      return demoReviews.some(
        (r) =>
          r.businessId === businessId &&
          r.submitterFingerprint === fingerprint &&
          r.createdAt >= since,
      );
    }
    throw new Error(error.message);
  }
  return data != null;
}

export { DUPLICATE_REVIEW_ERROR };

export async function createReviewForBusiness(
  businessId: number,
  body: CreateReviewBody,
  fingerprint: string,
): Promise<ReviewPublic> {
  const windowMs = 24 * 60 * 60 * 1000;
  if (await hasRecentReviewFromFingerprint(businessId, fingerprint, windowMs)) {
    throw new Error(DUPLICATE_REVIEW_ERROR);
  }

  const sb = getSupabaseAdmin();
  if (!sb) {
    const b = demoBusinesses.find((x) => x.id === businessId);
    if (!b) {
      throw new Error("Business not found");
    }
    const nextId = demoReviews.length
      ? Math.max(...demoReviews.map((r) => r.id)) + 1
      : 1;
    const created: Review = {
      id: nextId,
      businessId,
      rating: body.rating,
      comment: body.comment,
      authorName: body.authorName,
      submitterFingerprint: fingerprint,
      createdAt: new Date(),
    };
    demoReviews.push(created);
    return toPublicReview(created);
  }

  const { data, error } = await sb
    .from("reviews")
    .insert({
      business_id: businessId,
      rating: body.rating,
      comment: body.comment,
      author_name: body.authorName,
      submitter_fingerprint: fingerprint,
    })
    .select()
    .single();
  if (error) {
    if (isCatalogTablePermissionDenied(error.message)) {
      warnCatalogGrantMissingOnce();
      const b = demoBusinesses.find((x) => x.id === businessId);
      if (!b) {
        throw new Error("Business not found");
      }
      const nextId = demoReviews.length
        ? Math.max(...demoReviews.map((r) => r.id)) + 1
        : 1;
      const created: Review = {
        id: nextId,
        businessId,
        rating: body.rating,
        comment: body.comment,
        authorName: body.authorName,
        submitterFingerprint: fingerprint,
        createdAt: new Date(),
      };
      demoReviews.push(created);
      return toPublicReview(created);
    }
    throw new Error(error.message);
  }
  return toPublicReview(mapReview(data as ReviewRow));
}

export * from "./ownership";
