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

export async function createBusiness(business: InsertBusiness): Promise<Business> {
  const [row] = await db.insert(businesses).values(business).returning();
  return row;
}

export async function getBusinessBySlug(slug: string): Promise<Business | undefined> {
  const [row] = await db.select().from(businesses).where(eq(businesses.slug, slug));
  return row;
}

export async function getBusinessById(id: number): Promise<Business | undefined> {
  const [row] = await db.select().from(businesses).where(eq(businesses.id, id));
  return row;
}

export async function updateBusiness(id: number, updates: Partial<InsertBusiness>): Promise<Business> {
  const [row] = await db.update(businesses).set(updates).where(eq(businesses.id, id)).returning();
  return row;
}

export async function createService(service: InsertService): Promise<Service> {
  const [row] = await db.insert(services).values(service).returning();
  return row;
}

export async function getServicesByBusinessId(businessId: number): Promise<Service[]> {
  return db.select().from(services).where(eq(services.businessId, businessId));
}

export async function getServiceById(id: number): Promise<Service | undefined> {
  const [row] = await db.select().from(services).where(eq(services.id, id));
  return row;
}

export async function updateService(id: number, updates: Partial<InsertService>): Promise<Service> {
  const [row] = await db.update(services).set(updates).where(eq(services.id, id)).returning();
  return row;
}

export async function deleteService(id: number): Promise<void> {
  await db.delete(services).where(eq(services.id, id));
}

export async function createBooking(booking: InsertBooking): Promise<Booking> {
  const [row] = await db.insert(bookings).values(booking).returning();
  return row;
}

export async function getBookingsByBusinessId(businessId: number): Promise<Booking[]> {
  return db.select().from(bookings).where(eq(bookings.businessId, businessId));
}

export async function updateBookingStatus(id: number, status: string): Promise<Booking> {
  const [row] = await db.update(bookings).set({ status }).where(eq(bookings.id, id)).returning();
  return row;
}
