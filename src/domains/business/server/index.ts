/**
 * Business domain server barrel.
 *
 * Prefer adding new persistence helpers in focused modules under this folder
 * (e.g. `catalog-grants.ts`, `ownership.ts`) and re-export them
 * from here so existing `@/domains/business/server` imports keep working.
 * Avoid growing this file further when a coherent chunk can live elsewhere.
 */

import {
  type Business,
  type InsertBusiness,
  type Service,
  type InsertService,
  type Product,
  type InsertProduct,
  type SocialLink,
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
import {
  isCatalogTablePermissionDenied,
  warnCatalogGrantMissingOnce,
} from "@/domains/business/server/catalog-grants";
import { listCatalogFacetCategories } from "@/domains/business/business-categories";
import {
  DEFAULT_CATALOG_CURRENCY,
  normalizeCatalogCurrency,
} from "@/domains/business/lib/catalog-currencies";
import { normalizeCatalogCompareAtPrice } from "@/domains/business/lib/catalog-sale";
import { categoryMatchesFilter } from "@/domains/business/lib/catalog-filters";
import {
  collectCatalogLocations,
  collectPopularCatalogCities,
  locationMatchesFilter,
} from "@/domains/business/lib/catalog-location";
import { getSupabaseAdmin } from "@/shared/lib/supabase/supabase-server";
import { revalidateHomePages } from "@/shared/lib/revalidation/public-catalog";
import {
  resolveUniqueCatalogItemSlug,
  resolveUniqueCatalogItemSlugDemo,
  slugifyCatalogItemName,
} from "@/domains/business/server/catalog-item-slug";
import {
  applyDemoProductImage,
  applyDemoProductImageForSlug,
  applyDemoServiceImage,
  applyDemoServiceImageForSlug,
} from "@/domains/business/demo-catalog-images";
import {
  DEMO_BUSINESS_REGISTRY,
} from "@/domains/business/demo-pages";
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

function parseMapCoordinate(value: unknown): number | null {
  if (value == null) return null;
  const parsed =
    typeof value === "number" ? value : Number.parseFloat(String(value));
  return Number.isFinite(parsed) ? parsed : null;
}

type BusinessRow = {
  id: number;
  slug: string;
  name: string;
  email: string;
  description: string;
  category: string;
  address: string;
  map_latitude?: number | null;
  map_longitude?: number | null;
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
    description: row.description,
    category: row.category,
    address: row.address,
    mapLatitude: parseMapCoordinate(row.map_latitude),
    mapLongitude: parseMapCoordinate(row.map_longitude),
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

/** Fills missing profile/social media for shared demo pages when DB rows predate seeds. */
function applyDemoSocialDefaults(business: Business): Business {
  const seed = DEMO_BUSINESS_REGISTRY.find((demo) => demo.slug === business.slug);
  if (!seed) return business;
  const media = seed.media;
  return {
    ...business,
    // Keep demo category aligned with registry (and RU/EN labels), even if DB is stale.
    category: seed.category,
    logo: business.logo ?? media.logo,
    banner: business.banner ?? media.banner,
    instagram: business.instagram ?? media.instagram,
    telegram: business.telegram ?? media.telegram,
    socialLinks: business.socialLinks?.length
      ? business.socialLinks
      : [...media.socialLinks],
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
  compare_at_price?: string | number | null;
  currency?: string | null;
  category: string | null;
  image: string | null;
  images?: unknown;
  status: Service["status"];
  sort_order?: number | null;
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
  const images = normalizeCatalogImages(row.images, row.image);
  return {
    id: row.id,
    businessId: row.business_id,
    slug: row.slug?.trim() || slugifyCatalogItemName(row.name),
    name: row.name,
    description: row.description,
    price: String(row.price),
    compareAtPrice: mapCompareAtPrice(row.compare_at_price),
    currency: normalizeCatalogCurrency(row.currency),
    category: row.category,
    image: images[0] ?? null,
    images,
    status: row.status,
    sortOrder: row.sort_order ?? 0,
  };
}

type ProductRow = {
  id: number;
  business_id: number;
  slug?: string | null;
  name: string;
  description: string;
  price: string | number;
  compare_at_price?: string | number | null;
  currency?: string | null;
  category: string | null;
  image: string | null;
  images?: unknown;
  status: Product["status"];
  sort_order?: number | null;
};

function mapProduct(row: ProductRow): Product {
  const images = normalizeCatalogImages(row.images, row.image);
  return {
    id: row.id,
    businessId: row.business_id,
    slug: row.slug?.trim() || slugifyCatalogItemName(row.name),
    name: row.name,
    description: row.description,
    price: String(row.price),
    compareAtPrice: mapCompareAtPrice(row.compare_at_price),
    currency: normalizeCatalogCurrency(row.currency),
    category: row.category,
    image: images[0] ?? null,
    images,
    status: row.status,
    sortOrder: row.sort_order ?? 0,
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

function priceToDecimalInput(
  v: string | number | undefined,
): string | undefined {
  if (v === undefined) return undefined;
  return typeof v === "string" ? v : String(v);
}

function stringifyCatalogPrice(value: string | number): string {
  return typeof value === "number" ? String(value) : value;
}

function mapCompareAtPrice(
  value: string | number | null | undefined,
): string | null {
  if (value == null || value === "") return null;
  return String(value);
}

function toCatalogSearchItemPreview(item: Service | Product) {
  return {
    id: item.id,
    slug: item.slug,
    name: item.name,
    description: item.description,
    price: item.price,
    compareAtPrice: item.compareAtPrice,
    currency: item.currency,
    category: item.category,
    image: item.image,
    images: item.images,
  };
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

const demoBusinesses: Business[] = DEMO_BUSINESS_REGISTRY.map((seed, index) => ({
  id: index + 1,
  slug: seed.slug,
  name: seed.name,
  email: seed.email,
  description: seed.description,
  category: seed.category,
  address: seed.address,
  mapLatitude: null,
  mapLongitude: null,
  phone: seed.phone,
  businessHours: seed.businessHours,
  logo: seed.media.logo,
  banner: seed.media.banner,
  instagram: seed.media.instagram,
  telegram: seed.media.telegram,
  socialLinks: [...seed.media.socialLinks] satisfies SocialLink[],
  catalogCategories: null,
  pageActive: true,
})) as Business[];

const demoServices: Service[] = [];
const demoProducts: Product[] = [];

for (const [businessIndex, seed] of DEMO_BUSINESS_REGISTRY.entries()) {
  const businessId = businessIndex + 1;
  const demoServiceSortByCategory = new Map<string, number>();
  const demoServiceSlugs = new Set<string>();

  for (const serviceSeed of seed.services) {
    const catKey = catalogCategoryKey(serviceSeed.category);
    const sortOrder = demoServiceSortByCategory.get(catKey) ?? 0;
    demoServiceSortByCategory.set(catKey, sortOrder + 1);
    const itemSlug = resolveUniqueCatalogItemSlugDemo(
      serviceSeed.name,
      demoServiceSlugs,
    );
    demoServiceSlugs.add(itemSlug);
    demoServices.push(
      applyDemoServiceImage(seed.media, {
        id: demoServices.length + 1,
        businessId,
        slug: itemSlug,
        name: serviceSeed.name,
        description: serviceSeed.description,
        price: serviceSeed.price,
        compareAtPrice: serviceSeed.compareAtPrice ?? null,
        currency: "BYN",
        category: serviceSeed.category,
        image: serviceSeed.image,
        images: serviceSeed.images?.length
          ? serviceSeed.images
          : [serviceSeed.image],
        status: "active",
        sortOrder,
      }),
    );
  }

  const demoProductSortByCategory = new Map<string, number>();
  const demoProductSlugs = new Set<string>();

  for (const productSeed of seed.products) {
    const catKey = catalogCategoryKey(productSeed.category);
    const sortOrder = demoProductSortByCategory.get(catKey) ?? 0;
    demoProductSortByCategory.set(catKey, sortOrder + 1);
    const itemSlug = resolveUniqueCatalogItemSlugDemo(
      productSeed.name,
      demoProductSlugs,
    );
    demoProductSlugs.add(itemSlug);
    demoProducts.push(
      applyDemoProductImage(seed.media, {
        id: demoProducts.length + 1,
        businessId,
        slug: itemSlug,
        name: productSeed.name,
        description: productSeed.description,
        price: productSeed.price,
        compareAtPrice: productSeed.compareAtPrice ?? null,
        currency: "BYN",
        category: productSeed.category,
        image: productSeed.image,
        images: productSeed.images?.length
          ? productSeed.images
          : [productSeed.image],
        status: "active",
        sortOrder,
      }),
    );
  }
}

/** Pre-migration DBs lack `currency` on services/products; PostgREST returns PGRST204. */
function isMissingCatalogCurrencyColumnError(message: string): boolean {
  return message.includes("Could not find the 'currency' column");
}

function isMissingCatalogImagesColumnError(message: string): boolean {
  return message.includes("Could not find the 'images' column");
}

function isMissingCompareAtPriceColumnError(message: string): boolean {
  return message.includes("Could not find the 'compare_at_price' column");
}

function withoutCompareAtPriceColumn(
  row: Record<string, unknown>,
): Record<string, unknown> {
  const { compare_at_price: _omit, ...rest } = row;
  return rest;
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
  if (
    result.error &&
    row.compare_at_price !== undefined &&
    isMissingCompareAtPriceColumnError(result.error.message)
  ) {
    result = await sb
      .from(table)
      .insert(withoutCompareAtPriceColumn(row))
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
  if (
    result.error &&
    row.compare_at_price !== undefined &&
    isMissingCompareAtPriceColumnError(result.error.message)
  ) {
    result = await sb
      .from(table)
      .update(withoutCompareAtPriceColumn(row))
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
      description: business.description,
      category: business.category,
      address: business.address,
      mapLatitude: business.mapLatitude ?? null,
      mapLongitude: business.mapLongitude ?? null,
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
      description: business.description,
      category: business.category,
      address: business.address,
      map_latitude: business.mapLatitude ?? null,
      map_longitude: business.mapLongitude ?? null,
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
  if (updates.description !== undefined) row.description = updates.description;
  if (updates.category !== undefined) row.category = updates.category;
  if (updates.address !== undefined) row.address = updates.address;
  if (updates.mapLatitude !== undefined) row.map_latitude = updates.mapLatitude;
  if (updates.mapLongitude !== undefined) row.map_longitude = updates.mapLongitude;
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
    const { removeDemoBusinessOwner } = await import("./ownership");
    removeDemoBusinessOwner(id);
    return;
  }
  const { error } = await sb.from("businesses").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidateHomePages();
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
    const priceStr = stringifyCatalogPrice(service.price);
    const compareAtPrice = normalizeCatalogCompareAtPrice(
      priceStr,
      service.compareAtPrice,
    );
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
      compareAtPrice,
      currency: normalizeCatalogCurrency(service.currency),
      category: service.category ?? null,
      image: media.image,
      images: media.images,
      status: service.status === "hidden" ? "hidden" : "pending",
      sortOrder,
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
    compare_at_price: normalizeCatalogCompareAtPrice(
      stringifyCatalogPrice(service.price),
      service.compareAtPrice,
    ),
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
    .map((s) => applyDemoServiceImageForSlug(slug, s));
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
  if (!data) return undefined;
  const row = data as ServiceRow;
  const slug = await resolveBusinessSlug(row.business_id);
  return applyDemoServiceImageForSlug(slug, mapService(row));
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
  return data
    ? {
        business,
        service: applyDemoServiceImageForSlug(
          businessSlug,
          mapService(data as ServiceRow),
        ),
      }
    : undefined;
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
  return data
    ? {
        business,
        product: applyDemoProductImageForSlug(
          businessSlug,
          mapProduct(data as ProductRow),
        ),
      }
    : undefined;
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
    const { price: nextPrice, compareAtPrice: nextCompareAt, ...restUpd } = updates;
    const price =
      nextPrice !== undefined ? stringifyCatalogPrice(nextPrice) : prev.price;
    const compareAtPrice =
      nextCompareAt !== undefined
        ? normalizeCatalogCompareAtPrice(price, nextCompareAt)
        : normalizeCatalogCompareAtPrice(price, prev.compareAtPrice);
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
      price,
      compareAtPrice,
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
  if (updates.compareAtPrice !== undefined || updates.price !== undefined) {
    const existing =
      updates.compareAtPrice === undefined || updates.price === undefined
        ? await getServiceById(id)
        : undefined;
    const priceForSale =
      updates.price !== undefined
        ? stringifyCatalogPrice(updates.price)
        : (existing?.price ?? "0");
    const compareAtForSale =
      updates.compareAtPrice !== undefined
        ? updates.compareAtPrice
        : existing?.compareAtPrice;
    row.compare_at_price = normalizeCatalogCompareAtPrice(
      priceForSale,
      compareAtForSale,
    );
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
    const priceStr = stringifyCatalogPrice(product.price);
    const compareAtPrice = normalizeCatalogCompareAtPrice(
      priceStr,
      product.compareAtPrice,
    );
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
      compareAtPrice,
      currency: normalizeCatalogCurrency(product.currency),
      category: product.category ?? null,
      image: media.image,
      images: media.images,
      status: product.status === "hidden" ? "hidden" : "pending",
      sortOrder,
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
    compare_at_price: normalizeCatalogCompareAtPrice(
      stringifyCatalogPrice(product.price),
      product.compareAtPrice,
    ),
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
  if (!data) return undefined;
  const row = data as ProductRow;
  const slug = await resolveBusinessSlug(row.business_id);
  return applyDemoProductImageForSlug(slug, mapProduct(row));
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
    const { price: nextPrice, compareAtPrice: nextCompareAt, ...restUpd } = updates;
    const price =
      nextPrice !== undefined ? stringifyCatalogPrice(nextPrice) : prev.price;
    const compareAtPrice =
      nextCompareAt !== undefined
        ? normalizeCatalogCompareAtPrice(price, nextCompareAt)
        : normalizeCatalogCompareAtPrice(price, prev.compareAtPrice);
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
      price,
      compareAtPrice,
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
  if (updates.compareAtPrice !== undefined || updates.price !== undefined) {
    const existing =
      updates.compareAtPrice === undefined || updates.price === undefined
        ? await getProductById(id)
        : undefined;
    const priceForSale =
      updates.price !== undefined
        ? stringifyCatalogPrice(updates.price)
        : (existing?.price ?? "0");
    const compareAtForSale =
      updates.compareAtPrice !== undefined
        ? updates.compareAtPrice
        : existing?.compareAtPrice;
    row.compare_at_price = normalizeCatalogCompareAtPrice(
      priceForSale,
      compareAtForSale,
    );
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
    .map((g) => applyDemoProductImageForSlug(slug, g));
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
  "id, business_id, slug, name, description, price, compare_at_price, currency, category, image, images, status, businesses!inner(slug, name, logo, category, address, page_active)";

const PRODUCT_BROWSE_SELECT =
  "id, business_id, slug, name, description, price, compare_at_price, currency, category, image, images, status, businesses!inner(slug, name, logo, category, address, page_active)";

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
  return businesses.map((business) => ({ ...business }));
}

function listPublicCatalogCategoriesDemo(): CatalogFacetsResponse {
  const categories = listCatalogFacetCategories();
  const addresses = demoBusinesses.map((b) => b.address);
  const locations = collectCatalogLocations(addresses);
  const popularLocations = collectPopularCatalogCities(addresses);
  return { categories, locations, popularLocations };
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
      const categories = listCatalogFacetCategories();
      const addresses = rows.map((row) => row.address);
      const locations = collectCatalogLocations(addresses);
      const popularLocations = collectPopularCatalogCities(addresses);
      return { categories, locations, popularLocations };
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
      const biz = embedCatalogBusiness(raw.businesses);
      if (!biz || !businessMatchesCatalogFilters(biz, filters)) {
        continue;
      }
      const s = applyDemoServiceImageForSlug(biz.slug, mapService(raw));
      if (skipped < offset) {
        skipped += 1;
        continue;
      }
      hits.push({
        service: toCatalogSearchItemPreview(s),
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
      const biz = embedCatalogBusiness(raw.businesses);
      if (!biz || !businessMatchesCatalogFilters(biz, filters)) {
        continue;
      }
      const g = applyDemoProductImageForSlug(biz.slug, mapProduct(raw));
      if (skipped < offset) {
        skipped += 1;
        continue;
      }
      hits.push({
        product: toCatalogSearchItemPreview(g),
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
        service: toCatalogSearchItemPreview(s),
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
        product: toCatalogSearchItemPreview(g),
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
        service: toCatalogSearchItemPreview(s),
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
        product: toCatalogSearchItemPreview(g),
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
      const biz = embedCatalogBusiness(raw.businesses);
      if (!biz || !businessMatchesCatalogFilters(biz, filters)) continue;
      const s = applyDemoServiceImageForSlug(biz.slug, mapService(raw));
      if (skipped < offset) {
        skipped += 1;
        continue;
      }
      hits.push({
        service: toCatalogSearchItemPreview(s),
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
      const biz = embedCatalogBusiness(raw.businesses);
      if (!biz || !businessMatchesCatalogFilters(biz, filters)) continue;
      const g = applyDemoProductImageForSlug(biz.slug, mapProduct(raw));
      if (skipped < offset) {
        skipped += 1;
        continue;
      }
      hits.push({
        product: toCatalogSearchItemPreview(g),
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

export * from "./ownership";
