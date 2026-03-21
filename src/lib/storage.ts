import { Prisma } from "@prisma/client";
import type {
  Business as PrismaBusiness,
  Good as PrismaGood,
  Service as PrismaService,
} from "@prisma/client";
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
} from "@shared/schema";
import { prisma } from "@/lib/prisma";

const USE_DEMO_DATA = !process.env.DATABASE_URL;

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

function mapBusiness(row: PrismaBusiness): Business {
  return {
    ...row,
    socialLinks: parseSocialLinks(row.socialLinks),
  };
}

function mapService(row: PrismaService): Service {
  return { ...row, price: row.price.toString() };
}

function mapGood(row: PrismaGood): Good {
  return { ...row, price: row.price.toString() };
}

function priceToDecimalInput(
  v: string | number | undefined,
): string | undefined {
  if (v === undefined) return undefined;
  return typeof v === "string" ? v : String(v);
}

const demoBusinesses: Business[] = [];

demoBusinesses.push({
  id: 1,
  slug: "luxe-salon",
  name: "Luxe Hair & Beauty",
  email: "contact@luxesalon.com",
  password: "demo-password",
  description:
    "Premium hair styling and beauty services in the heart of the city. We specialize in modern cuts and coloring, from low‑maintenance looks to bold transformations. Our team focuses on healthy hair first, using high‑quality products and techniques that protect your strands. Whether you are coming in for a quick refresh or a full new style, we take time to understand your hair goals and daily routine. The salon is designed to feel calm and welcoming so you can relax while we work. Many of our clients have been with us for years, and we love building long‑term relationships based on trust, consistency, and honest advice.",
  category: "Beauty & Hair",
  address: "123 Fashion Ave, New York, NY",
  phone: "(555) 123-4567",
  businessHours: "Mon–Fri: 9am – 7pm\nSat: 10am – 4pm\nSun: Closed",
  logo: "https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&q=80&w=200&h=200",
  banner: null,
  instagram: "luxesalon",
  telegram: "luxesalon",
  socialLinks: [
    { name: "WhatsApp", url: "https://wa.me/15551234567" },
  ] satisfies SocialLink[],
} as Business);

const demoServices: Service[] = [
  {
    id: 1,
    businessId: 1,
    name: "Women's Haircut",
    description:
      "Wash, cut, and blow-dry style tailored to your face shape and hair texture. We start with a relaxing shampoo and scalp cleanse to prep your hair. Your stylist then consults with you on length, layers, and styling preferences before cutting. We use salon-grade products to protect and smooth your hair during the blow-dry. Styling is included, so you leave with a finished look you can show as a reference next time. Perfect for a fresh everyday cut or a small transformation without going too short.",
    duration: 60,
    price: "85.00",
    category: "Hair",
    image:
      "https://images.unsplash.com/photo-1517832606299-7ae9b720a186?auto=format&fit=crop&q=80&w=400&h=300",
    active: true,
  },
  {
    id: 2,
    businessId: 1,
    name: "Balayage Coloring",
    description: "Hand-painted highlights for a natural look.",
    duration: 180,
    price: "220.00",
    category: "Hair",
    image:
      "https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&q=80&w=400&h=300",
    active: true,
  },
  {
    id: 3,
    businessId: 1,
    name: "Manicure",
    description: "Classic manicure with gel polish.",
    duration: 45,
    price: "40.00",
    category: "Nails",
    image:
      "https://images.unsplash.com/photo-1604654894610-df63bc536371?auto=format&fit=crop&q=80&w=400&h=300",
    active: true,
  },
];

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

const demoGoods: Good[] = [
  {
    id: 1,
    businessId: 1,
    name: "Hair Care Set",
    description: "Shampoo, conditioner, and mask for at-home care.",
    price: "35.00",
    category: "Hair Care",
    image:
      "https://images.unsplash.com/photo-1559599101-f09722fb4948?auto=format&fit=crop&q=80&w=400&h=300",
    active: true,
  },
  {
    id: 2,
    businessId: 1,
    name: "Nail Polish Bundle",
    description: "Set of 3 seasonal shades.",
    price: "28.00",
    category: "Nails",
    image:
      "https://images.unsplash.com/photo-1604654894610-df63bc536371?auto=format&fit=crop&q=80&w=400&h=300",
    active: true,
  },
];

export async function createBusiness(
  business: InsertBusiness,
): Promise<Business> {
  if (USE_DEMO_DATA) {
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
    return created;
  }
  const row = await prisma.business.create({
    data: {
      slug: business.slug,
      name: business.name,
      email: business.email,
      password: business.password,
      description: business.description,
      category: business.category,
      address: business.address,
      phone: business.phone,
      businessHours: business.businessHours ?? undefined,
      logo: business.logo ?? undefined,
      banner: business.banner ?? undefined,
      instagram: business.instagram ?? undefined,
      telegram: business.telegram ?? undefined,
      socialLinks:
        business.socialLinks == null
          ? undefined
          : [...business.socialLinks],
    },
  });
  return mapBusiness(row);
}

export async function getBusinessBySlug(
  slug: string,
): Promise<Business | undefined> {
  if (USE_DEMO_DATA) {
    return demoBusinesses.find((b) => b.slug === slug);
  }
  const row = await prisma.business.findUnique({ where: { slug } });
  return row ? mapBusiness(row) : undefined;
}

export async function getBusinessById(
  id: number,
): Promise<Business | undefined> {
  if (USE_DEMO_DATA) {
    return demoBusinesses.find((b) => b.id === id);
  }
  const row = await prisma.business.findUnique({ where: { id } });
  return row ? mapBusiness(row) : undefined;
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

export async function updateBusiness(
  id: number,
  updates: Partial<InsertBusiness>,
): Promise<Business> {
  if (USE_DEMO_DATA) {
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
  const { socialLinks: rawLinks, ...rest } = updates;
  const data: Prisma.BusinessUpdateInput = { ...rest };
  if (rawLinks !== undefined) {
    if (rawLinks === null) {
      data.socialLinks = Prisma.JsonNull;
    } else {
      const n = normalizeSocialLinks(rawLinks);
      if (n !== undefined) {
        data.socialLinks = n === null ? Prisma.JsonNull : n;
      }
    }
  }
  const row = await prisma.business.update({
    where: { id },
    data,
  });
  return mapBusiness(row);
}

export async function createService(service: InsertService): Promise<Service> {
  if (USE_DEMO_DATA) {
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
    };
    demoServices.push(created);
    return created;
  }
  const row = await prisma.service.create({
    data: {
      businessId: service.businessId,
      name: service.name,
      description: service.description,
      duration: service.duration,
      price: priceToDecimalInput(service.price)!,
      category: service.category ?? undefined,
      image: service.image ?? undefined,
      active: service.active ?? true,
    },
  });
  return mapService(row);
}

export async function getServicesByBusinessId(
  businessId: number,
): Promise<Service[]> {
  if (USE_DEMO_DATA) {
    return demoServices.filter((s) => s.businessId === businessId && s.active);
  }
  const rows = await prisma.service.findMany({
    where: { businessId },
  });
  return rows.map(mapService);
}

export async function getServiceById(id: number): Promise<Service | undefined> {
  if (USE_DEMO_DATA) {
    return demoServices.find((s) => s.id === id);
  }
  const row = await prisma.service.findUnique({ where: { id } });
  return row ? mapService(row) : undefined;
}

export async function updateService(
  id: number,
  updates: Partial<InsertService>,
): Promise<Service> {
  if (USE_DEMO_DATA) {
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
  const { price, ...rest } = updates;
  const row = await prisma.service.update({
    where: { id },
    data: {
      ...rest,
      ...(price !== undefined && {
        price: priceToDecimalInput(price),
      }),
    },
  });
  return mapService(row);
}

export async function deleteService(id: number): Promise<void> {
  if (USE_DEMO_DATA) {
    const index = demoServices.findIndex((s) => s.id === id);
    if (index !== -1) {
      demoServices.splice(index, 1);
    }
    return;
  }
  await prisma.service.delete({ where: { id } });
}

export async function createGood(good: InsertGood): Promise<Good> {
  if (USE_DEMO_DATA) {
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
    };
    demoGoods.push(created);
    return created;
  }
  const row = await prisma.good.create({
    data: {
      businessId: good.businessId,
      name: good.name,
      description: good.description,
      price: priceToDecimalInput(good.price)!,
      category: good.category ?? undefined,
      image: good.image ?? undefined,
      active: good.active ?? true,
    },
  });
  return mapGood(row);
}

export async function getGoodsByBusinessId(
  businessId: number,
): Promise<Good[]> {
  if (USE_DEMO_DATA) {
    return demoGoods.filter((g) => g.businessId === businessId && g.active);
  }
  const rows = await prisma.good.findMany({
    where: { businessId },
  });
  return rows.map(mapGood);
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
  } else {
    copy.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }
  return copy;
}

export async function getReviewStats(
  businessId: number,
): Promise<{ averageRating: number | null; totalCount: number }> {
  if (USE_DEMO_DATA) {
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
  const agg = await prisma.review.aggregate({
    where: { businessId },
    _avg: { rating: true },
    _count: true,
  });
  const total = agg._count;
  const avgVal = agg._avg.rating;
  return {
    averageRating:
      avgVal != null && total > 0 ? Number(avgVal) : null,
    totalCount: total,
  };
}

export async function getReviewsForBusiness(
  businessId: number,
  options: { sort: ReviewSort; limit: number; offset: number },
): Promise<ReviewPublic[]> {
  const { sort, limit, offset } = options;
  if (USE_DEMO_DATA) {
    const list = demoReviews.filter((r) => r.businessId === businessId);
    const sorted = sortDemoReviews(list, sort);
    return sorted.slice(offset, offset + limit).map(toPublicReview);
  }
  const orderBy =
    sort === "highest"
      ? [{ rating: "desc" as const }, { createdAt: "desc" as const }]
      : [{ createdAt: "desc" as const }];
  const rows = await prisma.review.findMany({
    where: { businessId },
    orderBy,
    take: limit,
    skip: offset,
  });
  return rows.map(toPublicReview);
}

async function hasRecentReviewFromFingerprint(
  businessId: number,
  fingerprint: string,
  windowMs: number,
): Promise<boolean> {
  const since = new Date(Date.now() - windowMs);
  if (USE_DEMO_DATA) {
    return demoReviews.some(
      (r) =>
        r.businessId === businessId &&
        r.submitterFingerprint === fingerprint &&
        r.createdAt >= since,
    );
  }
  const row = await prisma.review.findFirst({
    where: {
      businessId,
      submitterFingerprint: fingerprint,
      createdAt: { gte: since },
    },
    select: { id: true },
  });
  return row != null;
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

  if (USE_DEMO_DATA) {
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

  const row = await prisma.review.create({
    data: {
      businessId,
      rating: body.rating,
      comment: body.comment,
      authorName: body.authorName,
      submitterFingerprint: fingerprint,
    },
  });
  return toPublicReview(row);
}
