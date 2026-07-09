import {
  type Business,
  type InsertBusiness,
  type Service,
  type InsertService,
  type Product,
  type InsertProduct,
  type SocialLink,
  type Review,
  type ReviewPublic,
  type CreateReviewBody,
  type UpdateReviewBody,
  type ReviewItemKind,
  type ReviewSort,
  type CatalogSearchResponse,
  type CatalogSearchServiceHit,
  type CatalogSearchProductHit,
  type CatalogSearchBusinessHit,
  type CatalogSearchOptions,
  type CatalogSearchKind,
  type CatalogFacetsResponse,
  type CatalogPagesResponse,
  type CatalogBrowseOptions,
  type CatalogCategories,
  type BusinessPublic,
  toBusinessPublic,
  CATALOG_HOME_PAGE_SIZE,
} from "@/domains/business/schemas";
import { REVIEW_EDIT_WINDOW_MS } from "@/domains/business/lib/review-edit-window";
import { mergeBusinessCategories } from "@/domains/business/business-categories";
import {
  DEFAULT_CATALOG_CURRENCY,
  normalizeCatalogCurrency,
} from "@/domains/business/lib/catalog-currencies";
import { categoryMatchesFilter } from "@/domains/business/lib/catalog-filters";
import {
  collectCatalogLocations,
  collectIndexableExploreCities,
  collectPopularCatalogCities,
  locationMatchesFilter,
} from "@/domains/business/lib/catalog-location";
import { getSupabaseAdmin } from "@/shared/lib/supabase/supabase-server";
import {
  resolveUniqueCatalogItemSlug,
  resolveUniqueCatalogItemSlugDemo,
  slugifyCatalogItemName,
} from "@/domains/business/server/catalog-item-slug";
import {
  applyDemoCafeProductImage,
  applyDemoCafeServiceImage,
  DEMO_CAFE_MEDIA,
} from "@/domains/business/demo-cafe-media";
import {
  DEMO_CAFE_PRODUCTS,
  DEMO_CAFE_SERVICES,
} from "@/domains/business/demo-cafe-catalog";
import { isBusinessPageActive } from "@/domains/business/server/page-active";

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
  catalog_categories: unknown;
  page_active?: boolean;
};

function parseCatalogCategories(v: unknown): CatalogCategories | null {
  if (!v || typeof v !== "object") return null;
  const record = v as Record<string, unknown>;
  const services = Array.isArray(record.services)
    ? record.services
        .filter((item): item is string => typeof item === "string")
        .map((item) => item.trim())
        .filter(Boolean)
    : [];
  const products = Array.isArray(record.products)
    ? record.products
        .filter((item): item is string => typeof item === "string")
        .map((item) => item.trim())
        .filter(Boolean)
    : [];
  if (services.length === 0 && products.length === 0) return null;
  return {
    services: [...new Set(services)],
    products: [...new Set(products)],
  };
}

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
    catalogCategories: parseCatalogCategories(row.catalog_categories),
    pageActive: row.page_active ?? true,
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
  slug?: string | null;
  name: string;
  description: string;
  price: string | number;
  currency?: string | null;
  category: string | null;
  image: string | null;
  images?: unknown;
  status: Service["status"];
  sort_order?: number | null;
  average_rating?: string | number | null;
  review_count?: number | null;
};

function normalizeCatalogImages(
  images: unknown,
  fallbackImage: string | null | undefined,
): string[] {
  const normalized = Array.isArray(images)
    ? images
        .filter((value): value is string => typeof value === "string")
        .map((value) => value.trim())
        .filter(Boolean)
    : [];
  if (normalized.length > 0) {
    return normalized.slice(0, 6);
  }
  const fallback = fallbackImage?.trim();
  return fallback ? [fallback] : [];
}

function resolveCatalogImagePayload(input: {
  image?: string | null;
  images?: string[];
}): { image: string | null; images: string[] } {
  const fromImages = (input.images ?? []).map((value) => value.trim()).filter(Boolean);
  const normalized = fromImages.length > 0 ? fromImages.slice(0, 6) : [];
  const fallback = input.image?.trim();
  if (normalized.length > 0) {
    return {
      image: normalized[0] ?? null,
      images: normalized,
    };
  }
  if (fallback) {
    return {
      image: fallback,
      images: [fallback],
    };
  }
  return { image: null, images: [] };
}

function mapService(row: ServiceRow): Service {
  const reviewCount = row.review_count ?? 0;
  const rawAvg = row.average_rating;
  const averageRating =
    rawAvg != null && reviewCount > 0 ? Number(rawAvg) : null;
  const images = normalizeCatalogImages(row.images, row.image);
  return {
    id: row.id,
    businessId: row.business_id,
    slug: row.slug?.trim() || slugifyCatalogItemName(row.name),
    name: row.name,
    description: row.description,
    price: String(row.price),
    currency: normalizeCatalogCurrency(row.currency),
    category: row.category,
    image: images[0] ?? null,
    images,
    status: row.status,
    sortOrder: row.sort_order ?? 0,
    averageRating,
    reviewCount,
  };
}

type ProductRow = {
  id: number;
  business_id: number;
  slug?: string | null;
  name: string;
  description: string;
  price: string | number;
  currency?: string | null;
  category: string | null;
  image: string | null;
  images?: unknown;
  status: Product["status"];
  sort_order?: number | null;
  average_rating?: string | number | null;
  review_count?: number | null;
};

function mapProduct(row: ProductRow): Product {
  const reviewCount = row.review_count ?? 0;
  const rawAvg = row.average_rating;
  const averageRating =
    rawAvg != null && reviewCount > 0 ? Number(rawAvg) : null;
  const images = normalizeCatalogImages(row.images, row.image);
  return {
    id: row.id,
    businessId: row.business_id,
    slug: row.slug?.trim() || slugifyCatalogItemName(row.name),
    name: row.name,
    description: row.description,
    price: String(row.price),
    currency: normalizeCatalogCurrency(row.currency),
    category: row.category,
    image: images[0] ?? null,
    images,
    status: row.status,
    sortOrder: row.sort_order ?? 0,
    averageRating,
    reviewCount,
  };
}

function catalogCategoryKey(category: string | null | undefined): string {
  return category?.trim() || "";
}

function matchesCatalogCategory(
  itemCategory: string | null,
  targetCategory: string | null,
): boolean {
  return catalogCategoryKey(itemCategory) === catalogCategoryKey(targetCategory);
}

function nextDemoSortOrder(
  items: Array<{ category: string | null; sortOrder: number }>,
  category: string | null,
): number {
  const key = catalogCategoryKey(category);
  let max = -1;
  for (const item of items) {
    if (catalogCategoryKey(item.category) !== key) continue;
    if (item.sortOrder > max) max = item.sortOrder;
  }
  return max + 1;
}

export type CatalogReorderKind = "service" | "product";

export type ReorderCatalogItemsInput = {
  businessId: number;
  kind: CatalogReorderKind;
  category: string | null;
  orderedIds: number[];
};

export class CatalogReorderError extends Error {
  constructor(
    message: string,
    readonly status: number = 400,
  ) {
    super(message);
    this.name = "CatalogReorderError";
  }
}

export async function reorderCatalogItems(
  input: ReorderCatalogItemsInput,
): Promise<void> {
  const { businessId, kind, category, orderedIds } = input;
  const sb = getSupabaseAdmin();

  if (!sb) {
    const list = kind === "service" ? demoServices : demoProducts;
    const inCategory = list.filter(
      (item) =>
        item.businessId === businessId &&
        matchesCatalogCategory(item.category, category),
    );
    const idSet = new Set(inCategory.map((item) => item.id));
    if (orderedIds.length !== inCategory.length) {
      throw new CatalogReorderError("Ordered ids must match category items");
    }
    for (const id of orderedIds) {
      if (!idSet.has(id)) {
        throw new CatalogReorderError("Invalid catalog item id");
      }
    }
    const byId = new Map(inCategory.map((item) => [item.id, item]));
    orderedIds.forEach((id, index) => {
      const item = byId.get(id);
      if (item) item.sortOrder = index;
    });
    list.sort((a, b) => {
      if (a.businessId !== b.businessId) return a.businessId - b.businessId;
      const cat = catalogCategoryKey(a.category).localeCompare(
        catalogCategoryKey(b.category),
      );
      if (cat !== 0) return cat;
      if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
      return a.id - b.id;
    });
    return;
  }

  const table = kind === "service" ? "services" : "products";
  let query = sb
    .from(table)
    .select("id, category")
    .eq("business_id", businessId);
  if (category === null || category.trim() === "") {
    query = query.is("category", null);
  } else {
    query = query.eq("category", category);
  }
  const { data, error } = await query;
  if (error) throw new Error(error.message);

  const rows = (data ?? []) as Array<{ id: number; category: string | null }>;
  const idSet = new Set(rows.map((row) => row.id));
  if (orderedIds.length !== rows.length) {
    throw new CatalogReorderError("Ordered ids must match category items");
  }
  for (const id of orderedIds) {
    if (!idSet.has(id)) {
      throw new CatalogReorderError("Invalid catalog item id");
    }
  }

  const results = await Promise.all(
    orderedIds.map((id, sortOrder) =>
      sb.from(table).update({ sort_order: sortOrder }).eq("id", id),
    ),
  );
  const failed = results.find((result) => result.error);
  if (failed?.error) throw new Error(failed.error.message);
}

async function nextCatalogSortOrder(
  businessId: number,
  category: string | null,
  kind: CatalogReorderKind,
): Promise<number> {
  const sb = getSupabaseAdmin();
  if (!sb) {
    const list = kind === "service" ? demoServices : demoProducts;
    return nextDemoSortOrder(list, category);
  }
  const table = kind === "service" ? "services" : "products";
  let query = sb
    .from(table)
    .select("sort_order")
    .eq("business_id", businessId)
    .order("sort_order", { ascending: false })
    .limit(1);
  if (category === null || category.trim() === "") {
    query = query.is("category", null);
  } else {
    query = query.eq("category", category);
  }
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  const top = (data?.[0] as { sort_order?: number } | undefined)?.sort_order;
  return top != null ? top + 1 : 0;
}

type ReviewRow = {
  id: number;
  business_id: number;
  item_kind: ReviewItemKind | null;
  item_id: number | null;
  rating: number;
  comment: string;
  image_urls: string[] | null;
  author_name: string | null;
  author_user_id: string | null;
  submitter_fingerprint: string;
  created_at: string;
};

function mapReview(row: ReviewRow): Review {
  return {
    id: row.id,
    businessId: row.business_id,
    itemKind: row.item_kind,
    itemId: row.item_id,
    rating: row.rating,
    comment: row.comment,
    imageUrls: (row.image_urls ?? []).filter((value) => value.trim().length > 0),
    authorName: row.author_name,
    authorUserId: row.author_user_id,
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
  category: "Cafe & Coffee",
  address: "123 Main St, Minsk, Belarus",
  phone: "+1 555-0100",
  businessHours: "Mon–Fri 7:00–18:00",
  logo: DEMO_CAFE_MEDIA.logo,
  banner: DEMO_CAFE_MEDIA.banner,
  instagram: DEMO_CAFE_MEDIA.instagram,
  telegram: DEMO_CAFE_MEDIA.telegram,
  socialLinks: [...DEMO_CAFE_MEDIA.socialLinks] satisfies SocialLink[],
  catalogCategories: null,
  pageActive: true,
} as Business);

demoBusinesses.push({
  id: 2,
  slug: "demo-salon",
  name: "Demo Salon",
  email: "salon@example.test",
  password: "demo-password",
  description:
    "Hair and beauty studio for cuts, color, and styling in a relaxed neighborhood setting.",
  category: "Beauty",
  address: "456 Oak Ave, Minsk, Belarus",
  phone: "+1 555-0200",
  businessHours: "Tue–Sat 9:00–20:00",
  logo: null,
  banner: null,
  instagram: null,
  telegram: null,
  socialLinks: null,
  catalogCategories: null,
  pageActive: true,
} as Business);

const demoServiceSortByCategory = new Map<string, number>();
const demoServiceSlugs = new Set<string>();
const demoServices: Service[] = DEMO_CAFE_SERVICES.map((seed, index) => {
  const catKey = catalogCategoryKey(seed.category);
  const sortOrder = demoServiceSortByCategory.get(catKey) ?? 0;
  demoServiceSortByCategory.set(catKey, sortOrder + 1);
  const slug = resolveUniqueCatalogItemSlugDemo(seed.name, demoServiceSlugs);
  demoServiceSlugs.add(slug);
  return applyDemoCafeServiceImage("demo-cafe", {
    id: index + 1,
    businessId: 1,
    slug,
    name: seed.name,
    description: seed.description,
    price: seed.price,
    currency: DEFAULT_CATALOG_CURRENCY,
    category: seed.category,
    image: null,
    images: [],
    status: "active",
    sortOrder,
    averageRating: seed.averageRating ?? null,
    reviewCount: seed.reviewCount ?? 0,
  });
});

const demoReviews: Review[] = [
  {
    id: 1,
    businessId: 1,
    itemKind: null,
    itemId: null,
    rating: 5,
    comment:
      "Wonderful experience from start to finish. The team was professional and the space is spotless.",
    imageUrls: [],
    authorName: "Alex M.",
    authorUserId: null,
    submitterFingerprint: "demo-fp-1",
    createdAt: new Date(Date.now() - 5 * 86400000),
  },
  {
    id: 2,
    businessId: 1,
    itemKind: null,
    itemId: null,
    rating: 4,
    comment:
      "Very happy with my visit. Only minor wait at peak time — still worth it.",
    imageUrls: [],
    authorName: "Sam",
    authorUserId: null,
    submitterFingerprint: "demo-fp-2",
    createdAt: new Date(Date.now() - 2 * 86400000),
  },
  {
    id: 3,
    businessId: 1,
    itemKind: null,
    itemId: null,
    rating: 5,
    comment: "Highly recommend. Fair prices and great attention to detail.",
    imageUrls: [],
    authorName: null,
    authorUserId: null,
    submitterFingerprint: "demo-fp-3",
    createdAt: new Date(Date.now() - 86400000),
  },
];

const demoProductSortByCategory = new Map<string, number>();
const demoProductSlugs = new Set<string>();
const demoProducts: Product[] = DEMO_CAFE_PRODUCTS.map((seed, index) => {
  const catKey = catalogCategoryKey(seed.category);
  const sortOrder = demoProductSortByCategory.get(catKey) ?? 0;
  demoProductSortByCategory.set(catKey, sortOrder + 1);
  const slug = resolveUniqueCatalogItemSlugDemo(seed.name, demoProductSlugs);
  demoProductSlugs.add(slug);
  return applyDemoCafeProductImage("demo-cafe", {
    id: index + 1,
    businessId: 1,
    slug,
    name: seed.name,
    description: seed.description,
    price: seed.price,
    currency: DEFAULT_CATALOG_CURRENCY,
    category: seed.category,
    image: null,
    images: [],
    status: "active",
    sortOrder,
    averageRating: seed.averageRating ?? null,
    reviewCount: seed.reviewCount ?? 0,
  });
});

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

/** Pre-migration DBs lack `currency` on services/products; PostgREST returns PGRST204. */
function isMissingCatalogCurrencyColumnError(message: string): boolean {
  return message.includes("Could not find the 'currency' column");
}

function isMissingCatalogImagesColumnError(message: string): boolean {
  return message.includes("Could not find the 'images' column");
}

function withoutCatalogCurrencyColumn(
  row: Record<string, unknown>,
): Record<string, unknown> {
  const { currency: _omit, ...rest } = row;
  return rest;
}

function withoutCatalogImagesColumn(
  row: Record<string, unknown>,
): Record<string, unknown> {
  const { images: _omit, ...rest } = row;
  return rest;
}

type CatalogItemTable = "services" | "products";

async function insertCatalogRow(
  sb: NonNullable<ReturnType<typeof getSupabaseAdmin>>,
  table: CatalogItemTable,
  row: Record<string, unknown>,
): Promise<ServiceRow | ProductRow> {
  let result = await sb.from(table).insert(row).select().single();
  if (
    result.error &&
    row.currency !== undefined &&
    isMissingCatalogCurrencyColumnError(result.error.message)
  ) {
    result = await sb
      .from(table)
      .insert(withoutCatalogCurrencyColumn(row))
      .select()
      .single();
  }
  if (
    result.error &&
    row.images !== undefined &&
    isMissingCatalogImagesColumnError(result.error.message)
  ) {
    result = await sb
      .from(table)
      .insert(withoutCatalogImagesColumn(row))
      .select()
      .single();
  }
  if (result.error) throw new Error(result.error.message);
  return result.data as ServiceRow | ProductRow;
}

async function updateCatalogRow(
  sb: NonNullable<ReturnType<typeof getSupabaseAdmin>>,
  table: CatalogItemTable,
  id: number,
  row: Record<string, unknown>,
): Promise<ServiceRow | ProductRow> {
  let result = await sb.from(table).update(row).eq("id", id).select().single();
  if (
    result.error &&
    row.currency !== undefined &&
    isMissingCatalogCurrencyColumnError(result.error.message)
  ) {
    result = await sb
      .from(table)
      .update(withoutCatalogCurrencyColumn(row))
      .eq("id", id)
      .select()
      .single();
  }
  if (
    result.error &&
    row.images !== undefined &&
    isMissingCatalogImagesColumnError(result.error.message)
  ) {
    result = await sb
      .from(table)
      .update(withoutCatalogImagesColumn(row))
      .eq("id", id)
      .select()
      .single();
  }
  if (result.error) throw new Error(result.error.message);
  return result.data as ServiceRow | ProductRow;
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
      catalogCategories: business.catalogCategories ?? null,
      pageActive: true,
    };
    demoBusinesses.push(created);
    if (ownerUserId) {
      const { setDemoBusinessOwner } = await import("./ownership");
      const { setDemoBusinessPageActive } = await import("./page-active");
      setDemoBusinessOwner(created.id, ownerUserId);
      setDemoBusinessPageActive(created.id, true);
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
      catalog_categories: business.catalogCategories ?? null,
      owner_user_id: ownerUserId ?? null,
      page_active: true,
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
  if ("catalogCategories" in updates && updates.catalogCategories !== undefined) {
    if (updates.catalogCategories === null) {
      row.catalog_categories = null;
    } else {
      row.catalog_categories = {
        services: updates.catalogCategories.services,
        products: updates.catalogCategories.products,
      };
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

export async function deleteBusiness(id: number): Promise<void> {
  const sb = getSupabaseAdmin();
  if (!sb) {
    const index = demoBusinesses.findIndex((b) => b.id === id);
    if (index === -1) {
      throw new Error("Business not found");
    }
    demoBusinesses.splice(index, 1);
    for (let i = demoServices.length - 1; i >= 0; i--) {
      if (demoServices[i]!.businessId === id) {
        demoServices.splice(i, 1);
      }
    }
    for (let i = demoProducts.length - 1; i >= 0; i--) {
      if (demoProducts[i]!.businessId === id) {
        demoProducts.splice(i, 1);
      }
    }
    for (let i = demoReviews.length - 1; i >= 0; i--) {
      if (demoReviews[i]!.businessId === id) {
        demoReviews.splice(i, 1);
      }
    }
    const { removeDemoBusinessOwner } = await import("./ownership");
    removeDemoBusinessOwner(id);
    return;
  }
  const { error } = await sb.from("businesses").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

export async function createService(service: InsertService): Promise<Service> {
  const media = resolveCatalogImagePayload({
    image: service.image,
    images: service.images,
  });
  const slug = await resolveUniqueCatalogItemSlug(
    service.businessId,
    service.name,
    "service",
    { preferredSlug: service.slug ?? null },
  );
  const sb = getSupabaseAdmin();
  if (!sb) {
    const nextId = demoServices.length
      ? demoServices[demoServices.length - 1]!.id + 1
      : 1;
    const priceStr =
      typeof service.price === "number"
        ? String(service.price)
        : service.price;
    const sortOrder =
      service.sortOrder ??
      nextDemoSortOrder(demoServices, service.category ?? null);
    const created: Service = {
      id: nextId,
      businessId: service.businessId,
      slug,
      name: service.name,
      description: service.description,
      price: priceStr,
      currency: normalizeCatalogCurrency(service.currency),
      category: service.category ?? null,
      image: media.image,
      images: media.images,
      status: service.status === "hidden" ? "hidden" : "pending",
      sortOrder,
      averageRating: null,
      reviewCount: 0,
    };
    demoServices.push(created);
    return created;
  }
  const sortOrder =
    service.sortOrder ??
    (await nextCatalogSortOrder(
      service.businessId,
      service.category ?? null,
      "service",
    ));
  const data = await insertCatalogRow(sb, "services", {
    business_id: service.businessId,
    slug,
    name: service.name,
    description: service.description,
    price: priceToDecimalInput(service.price)!,
    currency: normalizeCatalogCurrency(service.currency),
    category: service.category ?? null,
    image: media.image,
    images: media.images,
    status: service.status === "hidden" ? "hidden" : "pending",
    sort_order: sortOrder,
  });
  return mapService(data as ServiceRow);
}

export type CatalogListVisibility = "public" | "manage";

export async function getServicesByBusinessId(
  businessId: number,
  options: {
    limit?: number;
    offset?: number;
    visibility?: CatalogListVisibility;
  } = {},
): Promise<Service[]> {
  const { limit, offset = 0, visibility = "public" } = options;
  const sb = getSupabaseAdmin();
  if (!sb) {
    const list = demoServices
      .filter(
        (s) =>
          s.businessId === businessId &&
          (visibility === "manage" || s.status === "active"),
      )
      .sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id);
    return limit ? list.slice(offset, offset + limit) : list;
  }
  let query = sb
    .from("services")
    .select("*")
    .eq("business_id", businessId)
    .order("sort_order", { ascending: true })
    .order("id", { ascending: true });
  if (visibility === "public") {
    query = query.eq("status", "active");
  }
  if (limit) {
    query = query.range(offset, offset + limit - 1);
  }
  const { data, error } = await query;
  if (error) {
    if (isCatalogTablePermissionDenied(error.message)) {
      warnCatalogGrantMissingOnce();
      const list = demoServices
        .filter(
          (s) =>
            s.businessId === businessId &&
            (visibility === "manage" || s.status === "active"),
        )
        .sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id);
      return limit ? list.slice(offset, offset + limit) : list;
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

export async function getServiceByBusinessSlug(
  businessSlug: string,
  itemSlug: string,
): Promise<{ business: Business; service: Service } | undefined> {
  const business = await getBusinessBySlug(businessSlug);
  if (!business) return undefined;
  const pageActive = await isBusinessPageActive(business.id);
  if (!pageActive) return undefined;

  const sb = getSupabaseAdmin();
  if (!sb) {
    const service = demoServices.find(
      (item) =>
        item.businessId === business.id &&
        item.slug === itemSlug &&
        item.status === "active",
    );
    return service ? { business, service } : undefined;
  }

  const { data, error } = await sb
    .from("services")
    .select("*")
    .eq("business_id", business.id)
    .eq("slug", itemSlug)
    .eq("status", "active")
    .maybeSingle();
  if (error) {
    if (isCatalogTablePermissionDenied(error.message)) {
      warnCatalogGrantMissingOnce();
      const service = demoServices.find(
        (item) =>
          item.businessId === business.id &&
          item.slug === itemSlug &&
          item.status === "active",
      );
      return service ? { business, service } : undefined;
    }
    throw new Error(error.message);
  }
  return data ? { business, service: mapService(data as ServiceRow) } : undefined;
}

export async function getProductByBusinessSlug(
  businessSlug: string,
  itemSlug: string,
): Promise<{ business: Business; product: Product } | undefined> {
  const business = await getBusinessBySlug(businessSlug);
  if (!business) return undefined;
  const pageActive = await isBusinessPageActive(business.id);
  if (!pageActive) return undefined;

  const sb = getSupabaseAdmin();
  if (!sb) {
    const product = demoProducts.find(
      (item) =>
        item.businessId === business.id &&
        item.slug === itemSlug &&
        item.status === "active",
    );
    return product ? { business, product } : undefined;
  }

  const { data, error } = await sb
    .from("products")
    .select("*")
    .eq("business_id", business.id)
    .eq("slug", itemSlug)
    .eq("status", "active")
    .maybeSingle();
  if (error) {
    if (isCatalogTablePermissionDenied(error.message)) {
      warnCatalogGrantMissingOnce();
      const product = demoProducts.find(
        (item) =>
          item.businessId === business.id &&
          item.slug === itemSlug &&
          item.status === "active",
      );
      return product ? { business, product } : undefined;
    }
    throw new Error(error.message);
  }
  return data ? { business, product: mapProduct(data as ProductRow) } : undefined;
}

export async function updateService(
  id: number,
  updates: Partial<InsertService>,
): Promise<Service> {
  const media = resolveCatalogImagePayload({
    image: updates.image,
    images: updates.images,
  });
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
      image:
        updates.image !== undefined || updates.images !== undefined
          ? media.image
          : prev.image,
      images:
        updates.image !== undefined || updates.images !== undefined
          ? media.images
          : prev.images,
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
  if (updates.price !== undefined) {
    row.price = priceToDecimalInput(updates.price);
  }
  if (updates.currency !== undefined) {
    row.currency = normalizeCatalogCurrency(updates.currency);
  }
  if (updates.category !== undefined) row.category = updates.category;
  if (updates.image !== undefined || updates.images !== undefined) {
    row.image = media.image;
    row.images = media.images;
  }
  if (updates.status !== undefined) row.status = updates.status;
  const data = await updateCatalogRow(sb, "services", id, row);
  return mapService(data as ServiceRow);
}

/** Set any catalog status including pending/rejected (moderation finalize). */
export async function setServiceStatus(
  id: number,
  status: Service["status"],
): Promise<Service> {
  const sb = getSupabaseAdmin();
  if (!sb) {
    const index = demoServices.findIndex((s) => s.id === id);
    if (index === -1) throw new Error("Service not found");
    demoServices[index] = { ...demoServices[index]!, status };
    return demoServices[index]!;
  }
  const data = await updateCatalogRow(sb, "services", id, { status });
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

export async function createProduct(product: InsertProduct): Promise<Product> {
  const media = resolveCatalogImagePayload({
    image: product.image,
    images: product.images,
  });
  const slug = await resolveUniqueCatalogItemSlug(
    product.businessId,
    product.name,
    "product",
    { preferredSlug: product.slug ?? null },
  );
  const sb = getSupabaseAdmin();
  if (!sb) {
    const nextId = demoProducts.length
      ? demoProducts[demoProducts.length - 1]!.id + 1
      : 1;
    const priceStr =
      typeof product.price === "number" ? String(product.price) : product.price;
    const sortOrder =
      product.sortOrder ??
      nextDemoSortOrder(demoProducts, product.category ?? null);
    const created: Product = {
      id: nextId,
      businessId: product.businessId,
      slug,
      name: product.name,
      description: product.description,
      price: priceStr,
      currency: normalizeCatalogCurrency(product.currency),
      category: product.category ?? null,
      image: media.image,
      images: media.images,
      status: product.status === "hidden" ? "hidden" : "pending",
      sortOrder,
      averageRating: null,
      reviewCount: 0,
    };
    demoProducts.push(created);
    return created;
  }
  const sortOrder =
    product.sortOrder ??
    (await nextCatalogSortOrder(
      product.businessId,
      product.category ?? null,
      "product",
    ));
  const data = await insertCatalogRow(sb, "products", {
    business_id: product.businessId,
    slug,
    name: product.name,
    description: product.description,
    price: priceToDecimalInput(product.price)!,
    currency: normalizeCatalogCurrency(product.currency),
    category: product.category ?? null,
    image: media.image,
    images: media.images,
    status: product.status === "hidden" ? "hidden" : "pending",
    sort_order: sortOrder,
  });
  return mapProduct(data as ProductRow);
}

export async function getProductById(id: number): Promise<Product | undefined> {
  const sb = getSupabaseAdmin();
  if (!sb) {
    return demoProducts.find((g) => g.id === id);
  }
  const { data, error } = await sb
    .from("products")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) {
    if (isCatalogTablePermissionDenied(error.message)) {
      warnCatalogGrantMissingOnce();
      return demoProducts.find((g) => g.id === id);
    }
    throw new Error(error.message);
  }
  return data ? mapProduct(data as ProductRow) : undefined;
}

export async function updateProduct(
  id: number,
  updates: Partial<InsertProduct>,
): Promise<Product> {
  const media = resolveCatalogImagePayload({
    image: updates.image,
    images: updates.images,
  });
  const sb = getSupabaseAdmin();
  if (!sb) {
    const index = demoProducts.findIndex((g) => g.id === id);
    if (index === -1) {
      throw new Error("Product not found");
    }
    const prev = demoProducts[index]!;
    const { price: nextPrice, ...restUpd } = updates;
    const merged: Product = {
      ...prev,
      ...restUpd,
      image:
        updates.image !== undefined || updates.images !== undefined
          ? media.image
          : prev.image,
      images:
        updates.image !== undefined || updates.images !== undefined
          ? media.images
          : prev.images,
      price:
        nextPrice !== undefined
          ? typeof nextPrice === "number"
            ? String(nextPrice)
            : nextPrice
          : prev.price,
    };
    demoProducts[index] = merged;
    return merged;
  }
  const row: Record<string, unknown> = {};
  if (updates.businessId !== undefined) row.business_id = updates.businessId;
  if (updates.name !== undefined) row.name = updates.name;
  if (updates.description !== undefined) row.description = updates.description;
  if (updates.price !== undefined) {
    row.price = priceToDecimalInput(updates.price);
  }
  if (updates.currency !== undefined) {
    row.currency = normalizeCatalogCurrency(updates.currency);
  }
  if (updates.category !== undefined) row.category = updates.category;
  if (updates.image !== undefined || updates.images !== undefined) {
    row.image = media.image;
    row.images = media.images;
  }
  if (updates.status !== undefined) row.status = updates.status;
  const data = await updateCatalogRow(sb, "products", id, row);
  return mapProduct(data as ProductRow);
}

/** Set any catalog status including pending/rejected (moderation finalize). */
export async function setProductStatus(
  id: number,
  status: Product["status"],
): Promise<Product> {
  const sb = getSupabaseAdmin();
  if (!sb) {
    const index = demoProducts.findIndex((g) => g.id === id);
    if (index === -1) throw new Error("Product not found");
    demoProducts[index] = { ...demoProducts[index]!, status };
    return demoProducts[index]!;
  }
  const data = await updateCatalogRow(sb, "products", id, { status });
  return mapProduct(data as ProductRow);
}

export async function deleteProduct(id: number): Promise<void> {
  const sb = getSupabaseAdmin();
  if (!sb) {
    const index = demoProducts.findIndex((g) => g.id === id);
    if (index !== -1) {
      demoProducts.splice(index, 1);
    }
    return;
  }
  const { error } = await sb.from("products").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

export async function getProductsByBusinessId(
  businessId: number,
  options: {
    limit?: number;
    offset?: number;
    visibility?: CatalogListVisibility;
  } = {},
): Promise<Product[]> {
  const { limit, offset = 0, visibility = "public" } = options;
  const sb = getSupabaseAdmin();
  if (!sb) {
    const list = demoProducts
      .filter(
        (g) =>
          g.businessId === businessId &&
          (visibility === "manage" || g.status === "active"),
      )
      .sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id);
    return limit ? list.slice(offset, offset + limit) : list;
  }
  let query = sb
    .from("products")
    .select("*")
    .eq("business_id", businessId)
    .order("sort_order", { ascending: true })
    .order("id", { ascending: true });
  if (visibility === "public") {
    query = query.eq("status", "active");
  }
  if (limit) {
    query = query.range(offset, offset + limit - 1);
  }
  const { data, error } = await query;
  if (error) {
    if (isCatalogTablePermissionDenied(error.message)) {
      warnCatalogGrantMissingOnce();
      const list = demoProducts
        .filter(
          (g) =>
            g.businessId === businessId &&
            (visibility === "manage" || g.status === "active"),
        )
        .sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id);
      return limit ? list.slice(offset, offset + limit) : list;
    }
    throw new Error(error.message);
  }
  const slug = await resolveBusinessSlug(businessId);
  return (data as ProductRow[])
    .map(mapProduct)
    .map((g) => applyDemoCafeProductImage(slug, g));
}

/** DB batch size when scanning services/products for home browse pagination. */
const CATALOG_BROWSE_FETCH_PAGE_SIZE = 200;

function resolveCatalogPageParams(options: {
  limit?: number;
  offset?: number;
}): { limit: number; offset: number } {
  return {
    limit: options.limit ?? CATALOG_HOME_PAGE_SIZE,
    offset: options.offset ?? 0,
  };
}

const SERVICE_BROWSE_SELECT =
  "id, business_id, slug, name, description, price, currency, category, image, images, status, businesses!inner(slug, name, logo, category, address, page_active)";

const PRODUCT_BROWSE_SELECT =
  "id, business_id, slug, name, description, price, currency, category, image, images, status, businesses!inner(slug, name, logo, category, address, page_active)";

function escapeIlikePattern(raw: string): string {
  return raw.replace(/\\/g, "\\\\").replace(/%/g, "\\%").replace(/_/g, "\\_");
}


function applyCatalogSearchKind(
  result: CatalogSearchResponse,
  kind: CatalogSearchKind,
): CatalogSearchResponse {
  if (kind === "all") return result;
  if (kind === "businesses") {
    return { businesses: result.businesses, services: [], products: [] };
  }
  if (kind === "services") {
    return { businesses: [], services: result.services, products: [] };
  }
  return { businesses: [], services: [], products: result.products };
}

async function enrichBusinessSearchHits(
  businesses: BusinessPublic[],
): Promise<CatalogSearchBusinessHit[]> {
  const hits: CatalogSearchBusinessHit[] = [];
  for (const business of businesses) {
    const stats = await getReviewStats(business.id);
    hits.push({
      ...business,
      averageRating: stats.averageRating,
      reviewCount: stats.totalCount,
    });
  }
  return hits;
}

function listPublicCatalogCategoriesDemo(): CatalogFacetsResponse {
  const categories = mergeBusinessCategories(
    demoBusinesses.map((b) => b.category),
  );
  const addresses = demoBusinesses.map((b) => b.address);
  const locations = collectCatalogLocations(addresses);
  const popularLocations = collectPopularCatalogCities(addresses);
  const exploreCities = collectIndexableExploreCities(addresses);
  return { categories, locations, popularLocations, exploreCities };
}

export type BusinessLocationCategoryRow = Readonly<{
  address: string;
  category: string;
}>;

function listPublicBusinessLocationCategoryRowsDemo(): BusinessLocationCategoryRow[] {
  return demoBusinesses.map((business) => ({
    address: business.address,
    category: business.category,
  }));
}

export function listPublicBusinessLocationCategoryRows(): Promise<
  BusinessLocationCategoryRow[]
> {
  const sb = getSupabaseAdmin();
  if (!sb) {
    return Promise.resolve(listPublicBusinessLocationCategoryRowsDemo());
  }

  return (async () => {
    try {
      const { data, error } = await sb
        .from("businesses")
        .select("category, address");
      if (error) throw new Error(error.message);
      const rows =
        (data as { category: string; address: string }[] | null) ?? [];
      return rows.map((row) => ({
        address: row.address,
        category: row.category,
      }));
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      if (isCatalogTablePermissionDenied(msg)) {
        warnCatalogGrantMissingOnce();
        return listPublicBusinessLocationCategoryRowsDemo();
      }
      throw e;
    }
  })();
}

export function listPublicCatalogCategories(): Promise<CatalogFacetsResponse> {
  const sb = getSupabaseAdmin();
  if (!sb) {
    return Promise.resolve(listPublicCatalogCategoriesDemo());
  }

  return (async () => {
    try {
      const { data, error } = await sb
        .from("businesses")
        .select("category, address")
        .order("category");
      if (error) throw new Error(error.message);
      const rows = (data as { category: string; address: string }[] | null) ?? [];
      const categories = mergeBusinessCategories(
        rows.map((row) => row.category),
      );
      const addresses = rows.map((row) => row.address);
      const locations = collectCatalogLocations(addresses);
      const popularLocations = collectPopularCatalogCities(addresses);
      const exploreCities = collectIndexableExploreCities(addresses);
      return { categories, locations, popularLocations, exploreCities };
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      if (isCatalogTablePermissionDenied(msg)) {
        warnCatalogGrantMissingOnce();
        return listPublicCatalogCategoriesDemo();
      }
      throw e;
    }
  })();
}

function businessMatchesCatalogFilters(
  business: { category: string; address: string },
  options: { category?: string[]; location?: string[] },
): boolean {
  return (
    categoryMatchesFilter(business.category, options.category) &&
    locationMatchesFilter(business.address, options.location)
  );
}

type CatalogEmbedBusiness = {
  slug: string;
  name: string;
  logo: string | null;
  category: string;
  address: string;
};

function embedCatalogBusiness(
  v: CatalogEmbedBusiness | CatalogEmbedBusiness[] | null | undefined,
): CatalogEmbedBusiness | undefined {
  if (v == null) return undefined;
  return Array.isArray(v) ? v[0] : v;
}

type ServiceBrowseRow = ServiceRow & {
  businesses: CatalogEmbedBusiness | CatalogEmbedBusiness[];
};

type ProductBrowseRow = ProductRow & {
  businesses: CatalogEmbedBusiness | CatalogEmbedBusiness[];
};

async function fetchActiveServiceBrowseHits(
  sb: NonNullable<ReturnType<typeof getSupabaseAdmin>>,
  filters: { category?: string[]; location?: string[] },
  limit: number,
  offset: number,
): Promise<CatalogSearchServiceHit[]> {
  const hits: CatalogSearchServiceHit[] = [];
  let skipped = 0;
  let from = 0;
  while (hits.length < limit) {
    const { data, error } = await sb
      .from("services")
      .select(SERVICE_BROWSE_SELECT)
      .eq("status", "active")
      .eq("businesses.page_active", true)
      .order("name", { ascending: true })
      .range(from, from + CATALOG_BROWSE_FETCH_PAGE_SIZE - 1);
    if (error) throw new Error(error.message);
    const batch = (data as ServiceBrowseRow[] | null) ?? [];
    for (const raw of batch) {
      const s = mapService(raw);
      const biz = embedCatalogBusiness(raw.businesses);
      if (!biz || !businessMatchesCatalogFilters(biz, filters)) {
        continue;
      }
      if (skipped < offset) {
        skipped += 1;
        continue;
      }
      hits.push({
        service: {
          id: s.id,
          slug: s.slug,
          name: s.name,
          description: s.description,
          price: s.price,
          currency: s.currency,
          category: s.category,
          image: s.image,
          images: s.images,
          averageRating: s.averageRating,
          reviewCount: s.reviewCount,
        },
        business: {
          id: s.businessId,
          slug: biz.slug,
          name: biz.name,
          logo: biz.logo,
        },
      });
      if (hits.length >= limit) return hits;
    }
    if (batch.length < CATALOG_BROWSE_FETCH_PAGE_SIZE) break;
    from += CATALOG_BROWSE_FETCH_PAGE_SIZE;
  }
  return hits;
}

async function fetchActiveProductBrowseHits(
  sb: NonNullable<ReturnType<typeof getSupabaseAdmin>>,
  filters: { category?: string[]; location?: string[] },
  limit: number,
  offset: number,
): Promise<CatalogSearchProductHit[]> {
  const hits: CatalogSearchProductHit[] = [];
  let skipped = 0;
  let from = 0;
  while (hits.length < limit) {
    const { data, error } = await sb
      .from("products")
      .select(PRODUCT_BROWSE_SELECT)
      .eq("status", "active")
      .eq("businesses.page_active", true)
      .order("name", { ascending: true })
      .range(from, from + CATALOG_BROWSE_FETCH_PAGE_SIZE - 1);
    if (error) throw new Error(error.message);
    const batch = (data as ProductBrowseRow[] | null) ?? [];
    for (const raw of batch) {
      const g = mapProduct(raw);
      const biz = embedCatalogBusiness(raw.businesses);
      if (!biz || !businessMatchesCatalogFilters(biz, filters)) {
        continue;
      }
      if (skipped < offset) {
        skipped += 1;
        continue;
      }
      hits.push({
        product: {
          id: g.id,
          slug: g.slug,
          name: g.name,
          description: g.description,
          price: g.price,
          currency: g.currency,
          category: g.category,
          image: g.image,
          images: g.images,
          averageRating: g.averageRating,
          reviewCount: g.reviewCount,
        },
        business: {
          id: g.businessId,
          slug: biz.slug,
          name: biz.name,
          logo: biz.logo,
        },
      });
      if (hits.length >= limit) return hits;
    }
    if (batch.length < CATALOG_BROWSE_FETCH_PAGE_SIZE) break;
    from += CATALOG_BROWSE_FETCH_PAGE_SIZE;
  }
  return hits;
}

async function fetchActiveBusinessBrowseHits(
  sb: NonNullable<ReturnType<typeof getSupabaseAdmin>>,
  filters: { category?: string[]; location?: string[] },
  limit: number,
  offset: number,
): Promise<CatalogSearchBusinessHit[]> {
  const matched: BusinessPublic[] = [];
  let skipped = 0;
  let from = 0;
  const fetchSize = Math.max(limit * 3, CATALOG_BROWSE_FETCH_PAGE_SIZE);
  while (matched.length < limit) {
    const { data, error } = await sb
      .from("businesses")
      .select("*")
      .eq("page_active", true)
      .order("name", { ascending: true })
      .range(from, from + fetchSize - 1);
    if (error) throw new Error(error.message);
    const batch = (data as BusinessRow[] | null) ?? [];
    for (const row of batch) {
      const business = toBusinessPublic(mapBusiness(row));
      if (!businessMatchesCatalogFilters(business, filters)) continue;
      if (skipped < offset) {
        skipped += 1;
        continue;
      }
      matched.push(business);
      if (matched.length >= limit) {
        return enrichBusinessSearchHits(matched);
      }
    }
    if (batch.length < fetchSize) break;
    from += fetchSize;
  }
  return enrichBusinessSearchHits(matched);
}

function browseIncludesKind(
  kind: CatalogSearchKind,
  target: "businesses" | "services" | "products",
): boolean {
  return kind === "all" || kind === target;
}

async function listPublicCatalogPagesDemo(
  options: CatalogBrowseOptions = {},
): Promise<CatalogPagesResponse> {
  const {
    kind = "all",
    category: categoryFilter,
    location: locationFilter,
  } = options;
  const { limit, offset } = resolveCatalogPageParams(options);
  const filters = { category: categoryFilter, location: locationFilter };

  let businesses: CatalogSearchBusinessHit[] = [];
  if (browseIncludesKind(kind, "businesses")) {
    const matched: BusinessPublic[] = [];
    let skipped = 0;
    for (const b of demoBusinesses) {
      if (!businessMatchesCatalogFilters(b, filters)) continue;
      if (skipped < offset) {
        skipped += 1;
        continue;
      }
      matched.push(toBusinessPublic(b));
      if (matched.length >= limit) break;
    }
    businesses = await enrichBusinessSearchHits(matched);
  }

  const services: CatalogSearchServiceHit[] = [];
  if (browseIncludesKind(kind, "services")) {
    let skipped = 0;
    for (const s of demoServices) {
      if (!s.status || s.status !== "active") continue;
      const b = demoBusinesses.find((x) => x.id === s.businessId);
      if (!b || !businessMatchesCatalogFilters(b, filters)) continue;
      if (skipped < offset) {
        skipped += 1;
        continue;
      }
      services.push({
        service: {
          id: s.id,
          slug: s.slug,
          name: s.name,
          description: s.description,
          price: s.price,
          currency: s.currency,
          category: s.category,
          image: s.image,
          images: s.images,
          averageRating: s.averageRating,
          reviewCount: s.reviewCount,
        },
        business: { id: b.id, slug: b.slug, name: b.name, logo: b.logo },
      });
      if (services.length >= limit) break;
    }
  }

  const products: CatalogSearchProductHit[] = [];
  if (browseIncludesKind(kind, "products")) {
    let skipped = 0;
    for (const g of demoProducts) {
      if (!g.status || g.status !== "active") continue;
      const b = demoBusinesses.find((x) => x.id === g.businessId);
      if (!b || !businessMatchesCatalogFilters(b, filters)) continue;
      if (skipped < offset) {
        skipped += 1;
        continue;
      }
      products.push({
        product: {
          id: g.id,
          slug: g.slug,
          name: g.name,
          description: g.description,
          price: g.price,
          currency: g.currency,
          category: g.category,
          image: g.image,
          images: g.images,
          averageRating: g.averageRating,
          reviewCount: g.reviewCount,
        },
        business: { id: b.id, slug: b.slug, name: b.name, logo: b.logo },
      });
      if (products.length >= limit) break;
    }
  }

  return applyCatalogSearchKind({ businesses, services, products }, kind);
}

export async function listPublicCatalogPages(
  options: CatalogBrowseOptions = {},
): Promise<CatalogPagesResponse> {
  const sb = getSupabaseAdmin();
  if (!sb) {
    return listPublicCatalogPagesDemo(options);
  }

  const {
    kind = "all",
    category: categoryFilter,
    location: locationFilter,
  } = options;
  const { limit, offset } = resolveCatalogPageParams(options);
  const filters = { category: categoryFilter, location: locationFilter };

  try {
    let businesses: CatalogSearchBusinessHit[] = [];
    if (browseIncludesKind(kind, "businesses")) {
      businesses = await fetchActiveBusinessBrowseHits(sb, filters, limit, offset);
    }

    let services: CatalogSearchServiceHit[] = [];
    if (browseIncludesKind(kind, "services")) {
      services = await fetchActiveServiceBrowseHits(sb, filters, limit, offset);
    }

    let products: CatalogSearchProductHit[] = [];
    if (browseIncludesKind(kind, "products")) {
      products = await fetchActiveProductBrowseHits(sb, filters, limit, offset);
    }

    return applyCatalogSearchKind({ businesses, services, products }, kind);
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    if (isCatalogTablePermissionDenied(msg)) {
      warnCatalogGrantMissingOnce();
      return listPublicCatalogPagesDemo(options);
    }
    throw e;
  }
}

async function searchPublicCatalogDemo(
  trimmedQuery: string,
  options: CatalogSearchOptions = {},
): Promise<CatalogSearchResponse> {
  const { kind = "all", category: categoryFilter, location: locationFilter } =
    options;
  const { limit, offset } = resolveCatalogPageParams(options);
  const filters = { category: categoryFilter, location: locationFilter };
  const q = trimmedQuery.toLowerCase();
  const fieldMatch = (v: string | null | undefined) =>
    (v ?? "").toLowerCase().includes(q);

  let businesses: CatalogSearchBusinessHit[] = [];
  if (browseIncludesKind(kind, "businesses")) {
    const matched: BusinessPublic[] = [];
    let skipped = 0;
    for (const b of demoBusinesses) {
      if (
        !(
          fieldMatch(b.name) ||
          fieldMatch(b.slug) ||
          fieldMatch(b.description) ||
          fieldMatch(b.category)
        ) ||
        !businessMatchesCatalogFilters(b, filters)
      ) {
        continue;
      }
      if (skipped < offset) {
        skipped += 1;
        continue;
      }
      matched.push(toBusinessPublic(b));
      if (matched.length >= limit) break;
    }
    businesses = await enrichBusinessSearchHits(matched);
  }

  const services: CatalogSearchServiceHit[] = [];
  if (browseIncludesKind(kind, "services")) {
    let skipped = 0;
    for (const s of demoServices) {
      if (!s.status || s.status !== "active") continue;
      if (
        !fieldMatch(s.name) &&
        !fieldMatch(s.description) &&
        !fieldMatch(s.category)
      ) {
        continue;
      }
      const b = demoBusinesses.find((x) => x.id === s.businessId);
      if (!b || !businessMatchesCatalogFilters(b, filters)) {
        continue;
      }
      if (skipped < offset) {
        skipped += 1;
        continue;
      }
      services.push({
        service: {
          id: s.id,
          slug: s.slug,
          name: s.name,
          description: s.description,
          price: s.price,
          currency: s.currency,
          category: s.category,
          image: s.image,
          images: s.images,
          averageRating: s.averageRating,
          reviewCount: s.reviewCount,
        },
        business: { id: b.id, slug: b.slug, name: b.name, logo: b.logo },
      });
      if (services.length >= limit) break;
    }
  }

  const products: CatalogSearchProductHit[] = [];
  if (browseIncludesKind(kind, "products")) {
    let skipped = 0;
    for (const g of demoProducts) {
      if (!g.status || g.status !== "active") continue;
      if (
        !fieldMatch(g.name) &&
        !fieldMatch(g.description) &&
        !fieldMatch(g.category)
      ) {
        continue;
      }
      const b = demoBusinesses.find((x) => x.id === g.businessId);
      if (!b || !businessMatchesCatalogFilters(b, filters)) {
        continue;
      }
      if (skipped < offset) {
        skipped += 1;
        continue;
      }
      products.push({
        product: {
          id: g.id,
          slug: g.slug,
          name: g.name,
          description: g.description,
          price: g.price,
          currency: g.currency,
          category: g.category,
          image: g.image,
          images: g.images,
          averageRating: g.averageRating,
          reviewCount: g.reviewCount,
        },
        business: { id: b.id, slug: b.slug, name: b.name, logo: b.logo },
      });
      if (products.length >= limit) break;
    }
  }

  return applyCatalogSearchKind({ businesses, services, products }, kind);
}

async function searchBusinessCatalogHits(
  sb: NonNullable<ReturnType<typeof getSupabaseAdmin>>,
  trimmedQuery: string,
  filters: { category?: string[]; location?: string[] },
  limit: number,
  offset: number,
): Promise<CatalogSearchBusinessHit[]> {
  const pat = `%${escapeIlikePattern(trimmedQuery)}%`;
  const orBusiness = `name.ilike.${pat},slug.ilike.${pat},description.ilike.${pat},category.ilike.${pat}`;
  const matched: BusinessPublic[] = [];
  let skipped = 0;
  let from = 0;
  const fetchSize = Math.max(limit * 3, CATALOG_BROWSE_FETCH_PAGE_SIZE);
  while (matched.length < limit) {
    const { data, error } = await sb
      .from("businesses")
      .select("*")
      .eq("page_active", true)
      .or(orBusiness)
      .order("name", { ascending: true })
      .range(from, from + fetchSize - 1);
    if (error) throw new Error(error.message);
    const batch = (data as BusinessRow[] | null) ?? [];
    for (const row of batch) {
      const business = toBusinessPublic(mapBusiness(row));
      if (!businessMatchesCatalogFilters(business, filters)) continue;
      if (skipped < offset) {
        skipped += 1;
        continue;
      }
      matched.push(business);
      if (matched.length >= limit) {
        return enrichBusinessSearchHits(matched);
      }
    }
    if (batch.length < fetchSize) break;
    from += fetchSize;
  }
  return enrichBusinessSearchHits(matched);
}

async function searchServiceCatalogHits(
  sb: NonNullable<ReturnType<typeof getSupabaseAdmin>>,
  trimmedQuery: string,
  filters: { category?: string[]; location?: string[] },
  limit: number,
  offset: number,
): Promise<CatalogSearchServiceHit[]> {
  const pat = `%${escapeIlikePattern(trimmedQuery)}%`;
  const orItem = `name.ilike.${pat},description.ilike.${pat},category.ilike.${pat}`;
  const hits: CatalogSearchServiceHit[] = [];
  let skipped = 0;
  let from = 0;
  while (hits.length < limit) {
    const { data, error } = await sb
      .from("services")
      .select(SERVICE_BROWSE_SELECT)
      .eq("status", "active")
      .eq("businesses.page_active", true)
      .or(orItem)
      .order("name", { ascending: true })
      .range(from, from + CATALOG_BROWSE_FETCH_PAGE_SIZE - 1);
    if (error) throw new Error(error.message);
    const batch = (data as ServiceBrowseRow[] | null) ?? [];
    for (const raw of batch) {
      const s = mapService(raw);
      const biz = embedCatalogBusiness(raw.businesses);
      if (!biz || !businessMatchesCatalogFilters(biz, filters)) continue;
      if (skipped < offset) {
        skipped += 1;
        continue;
      }
      hits.push({
        service: {
          id: s.id,
          slug: s.slug,
          name: s.name,
          description: s.description,
          price: s.price,
          currency: s.currency,
          category: s.category,
          image: s.image,
          images: s.images,
          averageRating: s.averageRating,
          reviewCount: s.reviewCount,
        },
        business: {
          id: s.businessId,
          slug: biz.slug,
          name: biz.name,
          logo: biz.logo,
        },
      });
      if (hits.length >= limit) return hits;
    }
    if (batch.length < CATALOG_BROWSE_FETCH_PAGE_SIZE) break;
    from += CATALOG_BROWSE_FETCH_PAGE_SIZE;
  }
  return hits;
}

async function searchProductCatalogHits(
  sb: NonNullable<ReturnType<typeof getSupabaseAdmin>>,
  trimmedQuery: string,
  filters: { category?: string[]; location?: string[] },
  limit: number,
  offset: number,
): Promise<CatalogSearchProductHit[]> {
  const pat = `%${escapeIlikePattern(trimmedQuery)}%`;
  const orItem = `name.ilike.${pat},description.ilike.${pat},category.ilike.${pat}`;
  const hits: CatalogSearchProductHit[] = [];
  let skipped = 0;
  let from = 0;
  while (hits.length < limit) {
    const { data, error } = await sb
      .from("products")
      .select(PRODUCT_BROWSE_SELECT)
      .eq("status", "active")
      .eq("businesses.page_active", true)
      .or(orItem)
      .order("name", { ascending: true })
      .range(from, from + CATALOG_BROWSE_FETCH_PAGE_SIZE - 1);
    if (error) throw new Error(error.message);
    const batch = (data as ProductBrowseRow[] | null) ?? [];
    for (const raw of batch) {
      const g = mapProduct(raw);
      const biz = embedCatalogBusiness(raw.businesses);
      if (!biz || !businessMatchesCatalogFilters(biz, filters)) continue;
      if (skipped < offset) {
        skipped += 1;
        continue;
      }
      hits.push({
        product: {
          id: g.id,
          slug: g.slug,
          name: g.name,
          description: g.description,
          price: g.price,
          currency: g.currency,
          category: g.category,
          image: g.image,
          images: g.images,
          averageRating: g.averageRating,
          reviewCount: g.reviewCount,
        },
        business: {
          id: g.businessId,
          slug: biz.slug,
          name: biz.name,
          logo: biz.logo,
        },
      });
      if (hits.length >= limit) return hits;
    }
    if (batch.length < CATALOG_BROWSE_FETCH_PAGE_SIZE) break;
    from += CATALOG_BROWSE_FETCH_PAGE_SIZE;
  }
  return hits;
}

export async function searchPublicCatalog(
  query: string,
  options: CatalogSearchOptions = {},
): Promise<CatalogSearchResponse> {
  const trimmed = query.trim();
  const {
    kind = "all",
    category: categoryFilter,
    location: locationFilter,
  } = options;
  const { limit, offset } = resolveCatalogPageParams(options);
  const filters = { category: categoryFilter, location: locationFilter };
  const sb = getSupabaseAdmin();
  if (!sb) {
    return searchPublicCatalogDemo(trimmed, options);
  }

  try {
    let businesses: CatalogSearchBusinessHit[] = [];
    if (browseIncludesKind(kind, "businesses")) {
      businesses = await searchBusinessCatalogHits(
        sb,
        trimmed,
        filters,
        limit,
        offset,
      );
    }

    let services: CatalogSearchServiceHit[] = [];
    if (browseIncludesKind(kind, "services")) {
      services = await searchServiceCatalogHits(
        sb,
        trimmed,
        filters,
        limit,
        offset,
      );
    }

    let products: CatalogSearchProductHit[] = [];
    if (browseIncludesKind(kind, "products")) {
      products = await searchProductCatalogHits(
        sb,
        trimmed,
        filters,
        limit,
        offset,
      );
    }

    return applyCatalogSearchKind({ businesses, services, products }, kind);
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    if (isCatalogTablePermissionDenied(msg)) {
      warnCatalogGrantMissingOnce();
      return searchPublicCatalogDemo(trimmed, options);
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

type ReviewScope = { itemKind: ReviewItemKind; itemId: number } | null;

function getReviewScopeFromCreateBody(body: CreateReviewBody): ReviewScope {
  if (body.itemKind == null || body.itemId == null) return null;
  return { itemKind: body.itemKind, itemId: body.itemId };
}

function matchesReviewScope(review: Review, scope: ReviewScope): boolean {
  if (!scope) {
    return review.itemKind == null && review.itemId == null;
  }
  return review.itemKind === scope.itemKind && review.itemId === scope.itemId;
}

async function ensureReviewScopeItemExists(
  businessId: number,
  scope: ReviewScope,
): Promise<void> {
  if (!scope) return;
  const sb = getSupabaseAdmin();
  if (!sb) {
    const source = scope.itemKind === "service" ? demoServices : demoProducts;
    const found = source.some(
      (item) => item.id === scope.itemId && item.businessId === businessId,
    );
    if (!found) throw new Error("Review target item not found");
    return;
  }
  const table = scope.itemKind === "service" ? "services" : "products";
  const { data, error } = await sb
    .from(table)
    .select("id")
    .eq("id", scope.itemId)
    .eq("business_id", businessId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error("Review target item not found");
}

export async function getReviewStats(
  businessId: number,
  scope: ReviewScope = null,
): Promise<{ averageRating: number | null; totalCount: number }> {
  const sb = getSupabaseAdmin();
  if (!sb) {
    const list = demoReviews.filter(
      (r) => r.businessId === businessId && matchesReviewScope(r, scope),
    );
    if (list.length === 0) {
      return { averageRating: null, totalCount: 0 };
    }
    const sum = list.reduce((acc, r) => acc + r.rating, 0);
    return {
      averageRating: sum / list.length,
      totalCount: list.length,
    };
  }
  let statsQuery = sb
    .from("reviews")
    .select("rating", { count: "exact" })
    .eq("business_id", businessId);
  if (scope) {
    statsQuery = statsQuery
      .eq("item_kind", scope.itemKind)
      .eq("item_id", scope.itemId);
  } else {
    statsQuery = statsQuery.is("item_kind", null).is("item_id", null);
  }
  const { data, error, count } = await statsQuery;
  if (error) {
    if (isCatalogTablePermissionDenied(error.message)) {
      warnCatalogGrantMissingOnce();
      const list = demoReviews.filter(
        (r) => r.businessId === businessId && matchesReviewScope(r, scope),
      );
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
  options: {
    sort: ReviewSort;
    limit: number;
    offset: number;
    scope?: ReviewScope;
  },
): Promise<ReviewPublic[]> {
  const { sort, limit, offset, scope = null } = options;
  const sb = getSupabaseAdmin();
  if (!sb) {
    const list = demoReviews.filter(
      (r) => r.businessId === businessId && matchesReviewScope(r, scope),
    );
    const sorted = sortDemoReviews(list, sort);
    return sorted.slice(offset, offset + limit).map(toPublicReview);
  }
  let q = sb
    .from("reviews")
    .select("*")
    .eq("business_id", businessId);
  if (scope) {
    q = q.eq("item_kind", scope.itemKind).eq("item_id", scope.itemId);
  } else {
    q = q.is("item_kind", null).is("item_id", null);
  }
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
      const list = demoReviews.filter(
        (r) => r.businessId === businessId && matchesReviewScope(r, scope),
      );
      const sorted = sortDemoReviews(list, sort);
      return sorted.slice(offset, offset + limit).map(toPublicReview);
    }
    throw new Error(error.message);
  }
  return ((data as ReviewRow[]) ?? []).map((r) => toPublicReview(mapReview(r)));
}

async function hasRecentReviewFromFingerprint(
  businessId: number,
  scope: ReviewScope,
  fingerprint: string,
  windowMs: number,
): Promise<boolean> {
  const since = new Date(Date.now() - windowMs);
  const sb = getSupabaseAdmin();
  if (!sb) {
    return demoReviews.some(
      (r) =>
        r.businessId === businessId &&
        matchesReviewScope(r, scope) &&
        r.submitterFingerprint === fingerprint &&
        r.createdAt >= since,
    );
  }
  let duplicateQuery = sb
    .from("reviews")
    .select("id")
    .eq("business_id", businessId);
  if (scope) {
    duplicateQuery = duplicateQuery
      .eq("item_kind", scope.itemKind)
      .eq("item_id", scope.itemId);
  } else {
    duplicateQuery = duplicateQuery.is("item_kind", null).is("item_id", null);
  }
  const { data, error } = await duplicateQuery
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
          matchesReviewScope(r, scope) &&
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
  authorUserId: string | null = null,
): Promise<ReviewPublic> {
  const scope = getReviewScopeFromCreateBody(body);
  await ensureReviewScopeItemExists(businessId, scope);
  const windowMs = 24 * 60 * 60 * 1000;
  if (
    await hasRecentReviewFromFingerprint(
      businessId,
      scope,
      fingerprint,
      windowMs,
    )
  ) {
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
      itemKind: scope?.itemKind ?? null,
      itemId: scope?.itemId ?? null,
      rating: body.rating,
      comment: body.comment,
      imageUrls: body.imageUrls,
      authorName: body.authorName,
      authorUserId,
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
      item_kind: scope?.itemKind ?? null,
      item_id: scope?.itemId ?? null,
      rating: body.rating,
      comment: body.comment,
      author_name: body.authorName,
      author_user_id: authorUserId,
      submitter_fingerprint: fingerprint,
      image_urls: body.imageUrls,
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
        itemKind: scope?.itemKind ?? null,
        itemId: scope?.itemId ?? null,
        rating: body.rating,
        comment: body.comment,
        imageUrls: body.imageUrls,
        authorName: body.authorName,
        authorUserId,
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

export const REVIEW_EDIT_EXPIRED_ERROR = "REVIEW_EDIT_WINDOW_EXPIRED";
export const REVIEW_NOT_FOUND_ERROR = "REVIEW_NOT_FOUND";
export const REVIEW_FORBIDDEN_ERROR = "REVIEW_FORBIDDEN";

export async function updateReviewForBusiness(
  businessId: number,
  reviewId: number,
  body: UpdateReviewBody,
  userId: string,
): Promise<ReviewPublic> {
  const sb = getSupabaseAdmin();
  if (!sb) {
    const index = demoReviews.findIndex(
      (review) => review.id === reviewId && review.businessId === businessId,
    );
    if (index < 0) {
      throw new Error(REVIEW_NOT_FOUND_ERROR);
    }
    const existing = demoReviews[index]!;
    if (existing.authorUserId !== userId) {
      throw new Error(REVIEW_FORBIDDEN_ERROR);
    }
    if (Date.now() - existing.createdAt.getTime() >= REVIEW_EDIT_WINDOW_MS) {
      throw new Error(REVIEW_EDIT_EXPIRED_ERROR);
    }
    const updated: Review = {
      ...existing,
      rating: body.rating,
      comment: body.comment,
      imageUrls: body.imageUrls,
    };
    demoReviews[index] = updated;
    return toPublicReview(updated);
  }

  const { data: existing, error: fetchError } = await sb
    .from("reviews")
    .select("*")
    .eq("id", reviewId)
    .eq("business_id", businessId)
    .maybeSingle();
  if (fetchError) {
    throw new Error(fetchError.message);
  }
  if (!existing) {
    throw new Error(REVIEW_NOT_FOUND_ERROR);
  }

  const mapped = mapReview(existing as ReviewRow);
  if (mapped.authorUserId !== userId) {
    throw new Error(REVIEW_FORBIDDEN_ERROR);
  }
  if (Date.now() - mapped.createdAt.getTime() >= REVIEW_EDIT_WINDOW_MS) {
    throw new Error(REVIEW_EDIT_EXPIRED_ERROR);
  }

  const { data, error } = await sb
    .from("reviews")
    .update({
      rating: body.rating,
      comment: body.comment,
      image_urls: body.imageUrls,
    })
    .eq("id", reviewId)
    .eq("business_id", businessId)
    .select()
    .single();
  if (error) {
    throw new Error(error.message);
  }
  return toPublicReview(mapReview(data as ReviewRow));
}

export * from "./ownership";
export * from "./catalog-item-moderation";
export {
  followBusinessByFingerprint,
  getBusinessFollowersCount,
  getRequestFingerprint,
  unfollowBusinessByFingerprint,
} from "./follows";
export { uploadReviewImage } from "./review-image-upload";
