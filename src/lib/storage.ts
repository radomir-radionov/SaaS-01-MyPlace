import {
  type Business,
  type InsertBusiness,
  type Service,
  type InsertService,
  type Good,
  type InsertGood,
  type SocialLink,
  businesses,
  services,
  goods,
} from "@shared/schema";
import { db } from "@/lib/db";
import { eq } from "drizzle-orm";

const USE_DEMO_DATA = !process.env.DATABASE_URL;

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
  banner:
    "https://images.unsplash.com/photo-1521590832896-135934028345?auto=format&fit=crop&q=80&w=1200",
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
  const insertData = {
    ...business,
    socialLinks:
      business.socialLinks == null
        ? undefined
        : ((Array.isArray(business.socialLinks)
            ? [...business.socialLinks]
            : undefined) as SocialLink[] | undefined),
  };
  const [row] = await db.insert(businesses).values(insertData).returning();
  return row;
}

export async function getBusinessBySlug(
  slug: string,
): Promise<Business | undefined> {
  if (USE_DEMO_DATA) {
    return demoBusinesses.find((b) => b.slug === slug);
  }
  const [row] = await db
    .select()
    .from(businesses)
    .where(eq(businesses.slug, slug));
  return row;
}

export async function getBusinessById(
  id: number,
): Promise<Business | undefined> {
  if (USE_DEMO_DATA) {
    return demoBusinesses.find((b) => b.id === id);
  }
  const [row] = await db.select().from(businesses).where(eq(businesses.id, id));
  return row;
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
  const setValues = {
    ...rest,
    ...(rawLinks !== undefined && {
      socialLinks: normalizeSocialLinks(rawLinks),
    }),
  };
  type SetValues = Partial<Omit<InsertBusiness, "socialLinks">> & {
    socialLinks?: SocialLink[] | null;
  };
  const [row] = await db
    .update(businesses)
    .set(setValues as SetValues)
    .where(eq(businesses.id, id))
    .returning();
  return row;
}

export async function createService(service: InsertService): Promise<Service> {
  if (USE_DEMO_DATA) {
    const nextId = demoServices.length
      ? demoServices[demoServices.length - 1]!.id + 1
      : 1;
    const created: Service = {
      id: nextId,
      businessId: service.businessId,
      name: service.name,
      description: service.description,
      duration: service.duration,
      price: service.price,
      category: service.category ?? null,
      image: service.image ?? null,
      active: service.active ?? true,
    };
    demoServices.push(created);
    return created;
  }
  const [row] = await db.insert(services).values(service).returning();
  return row;
}

export async function getServicesByBusinessId(
  businessId: number,
): Promise<Service[]> {
  if (USE_DEMO_DATA) {
    return demoServices.filter((s) => s.businessId === businessId && s.active);
  }
  return db.select().from(services).where(eq(services.businessId, businessId));
}

export async function getServiceById(id: number): Promise<Service | undefined> {
  if (USE_DEMO_DATA) {
    return demoServices.find((s) => s.id === id);
  }
  const [row] = await db.select().from(services).where(eq(services.id, id));
  return row;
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
    demoServices[index] = { ...demoServices[index]!, ...updates };
    return demoServices[index]!;
  }
  const [row] = await db
    .update(services)
    .set(updates)
    .where(eq(services.id, id))
    .returning();
  return row;
}

export async function deleteService(id: number): Promise<void> {
  if (USE_DEMO_DATA) {
    const index = demoServices.findIndex((s) => s.id === id);
    if (index !== -1) {
      demoServices.splice(index, 1);
    }
    return;
  }
  await db.delete(services).where(eq(services.id, id));
}

export async function createGood(good: InsertGood): Promise<Good> {
  if (USE_DEMO_DATA) {
    const nextId = demoGoods.length
      ? demoGoods[demoGoods.length - 1]!.id + 1
      : 1;
    const created: Good = {
      id: nextId,
      businessId: good.businessId,
      name: good.name,
      description: good.description,
      price: good.price,
      category: good.category ?? null,
      image: good.image ?? null,
      active: good.active ?? true,
    };
    demoGoods.push(created);
    return created;
  }
  const [row] = await db.insert(goods).values(good).returning();
  return row;
}

export async function getGoodsByBusinessId(
  businessId: number,
): Promise<Good[]> {
  if (USE_DEMO_DATA) {
    return demoGoods.filter((g) => g.businessId === businessId && g.active);
  }
  return db.select().from(goods).where(eq(goods.businessId, businessId));
}
