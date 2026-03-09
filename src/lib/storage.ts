import {
  type Business,
  type InsertBusiness,
  type Service,
  type InsertService,
  type Booking,
  type InsertBooking,
  businesses,
  services,
  bookings,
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
    "Premium hair styling and beauty services in the heart of the city. We specialize in modern cuts and coloring.",
  category: "Beauty & Hair",
  address: "123 Fashion Ave, New York, NY",
  phone: "(555) 123-4567",
  logo:
    "https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&q=80&w=200&h=200",
  banner:
    "https://images.unsplash.com/photo-1521590832896-135934028345?auto=format&fit=crop&q=80&w=1200",
} as Business);

const demoServices: Service[] = [
  {
    id: 1,
    businessId: 1,
    name: "Women's Haircut",
    description: "Wash, cut, and blow-dry style.",
    duration: 60,
    price: "85.00",
    active: true,
  },
  {
    id: 2,
    businessId: 1,
    name: "Balayage Coloring",
    description: "Hand-painted highlights for a natural look.",
    duration: 180,
    price: "220.00",
    active: true,
  },
  {
    id: 3,
    businessId: 1,
    name: "Manicure",
    description: "Classic manicure with gel polish.",
    duration: 45,
    price: "40.00",
    active: true,
  },
];

const demoBookings: Booking[] = [
  {
    id: 1,
    businessId: 1,
    serviceId: 1,
    customerName: "Sarah Johnson",
    customerEmail: "sarah@example.com",
    customerPhone: "(555) 111-2222",
    date: "2023-10-15",
    time: "10:00 AM",
    status: "confirmed",
  },
  {
    id: 2,
    businessId: 1,
    serviceId: 3,
    customerName: "Emily Davis",
    customerEmail: "emily@example.com",
    customerPhone: "(555) 333-4444",
    date: "2023-10-15",
    time: "1:00 PM",
    status: "completed",
  },
  {
    id: 3,
    businessId: 1,
    serviceId: 2,
    customerName: "Jessica Williams",
    customerEmail: "jessica@example.com",
    customerPhone: "(555) 555-6666",
    date: "2023-10-16",
    time: "2:30 PM",
    status: "pending",
  },
];

export async function createBusiness(business: InsertBusiness): Promise<Business> {
  if (USE_DEMO_DATA) {
    const nextId = demoBusinesses.length ? demoBusinesses[demoBusinesses.length - 1]!.id + 1 : 1;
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
      logo: business.logo ?? null,
      banner: business.banner ?? null,
    };
    demoBusinesses.push(created);
    return created;
  }
  const [row] = await db.insert(businesses).values(business).returning();
  return row;
}

export async function getBusinessBySlug(slug: string): Promise<Business | undefined> {
  if (USE_DEMO_DATA) {
    return demoBusinesses.find((b) => b.slug === slug);
  }
  const [row] = await db.select().from(businesses).where(eq(businesses.slug, slug));
  return row;
}

export async function getBusinessById(id: number): Promise<Business | undefined> {
  if (USE_DEMO_DATA) {
    return demoBusinesses.find((b) => b.id === id);
  }
  const [row] = await db.select().from(businesses).where(eq(businesses.id, id));
  return row;
}

export async function updateBusiness(id: number, updates: Partial<InsertBusiness>): Promise<Business> {
  if (USE_DEMO_DATA) {
    const index = demoBusinesses.findIndex((b) => b.id === id);
    if (index === -1) {
      throw new Error("Business not found");
    }
    demoBusinesses[index] = { ...demoBusinesses[index]!, ...updates };
    return demoBusinesses[index]!;
  }
  const [row] = await db.update(businesses).set(updates).where(eq(businesses.id, id)).returning();
  return row;
}

export async function createService(service: InsertService): Promise<Service> {
  if (USE_DEMO_DATA) {
    const nextId = demoServices.length ? demoServices[demoServices.length - 1]!.id + 1 : 1;
    const created: Service = { id: nextId, active: true, ...service };
    demoServices.push(created);
    return created;
  }
  const [row] = await db.insert(services).values(service).returning();
  return row;
}

export async function getServicesByBusinessId(businessId: number): Promise<Service[]> {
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

export async function updateService(id: number, updates: Partial<InsertService>): Promise<Service> {
  if (USE_DEMO_DATA) {
    const index = demoServices.findIndex((s) => s.id === id);
    if (index === -1) {
      throw new Error("Service not found");
    }
    demoServices[index] = { ...demoServices[index]!, ...updates };
    return demoServices[index]!;
  }
  const [row] = await db.update(services).set(updates).where(eq(services.id, id)).returning();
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

export async function createBooking(booking: InsertBooking): Promise<Booking> {
  if (USE_DEMO_DATA) {
    const nextId = demoBookings.length ? demoBookings[demoBookings.length - 1]!.id + 1 : 1;
    const created: Booking = { id: nextId, status: "pending", ...booking };
    demoBookings.push(created);
    return created;
  }
  const [row] = await db.insert(bookings).values(booking).returning();
  return row;
}

export async function getBookingsByBusinessId(businessId: number): Promise<Booking[]> {
  if (USE_DEMO_DATA) {
    return demoBookings.filter((b) => b.businessId === businessId);
  }
  return db.select().from(bookings).where(eq(bookings.businessId, businessId));
}

export async function updateBookingStatus(id: number, status: string): Promise<Booking> {
  if (USE_DEMO_DATA) {
    const index = demoBookings.findIndex((b) => b.id === id);
    if (index === -1) {
      throw new Error("Booking not found");
    }
    demoBookings[index] = { ...demoBookings[index]!, status };
    return demoBookings[index]!;
  }
  const [row] = await db.update(bookings).set({ status }).where(eq(bookings.id, id)).returning();
  return row;
}
