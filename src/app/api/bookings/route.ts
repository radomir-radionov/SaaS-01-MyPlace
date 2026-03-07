import { NextRequest } from "next/server";
import { insertBookingSchema } from "@shared/schema";
import { createBooking, getBookingsByBusinessId } from "@/lib/storage";
import { z } from "zod";

export async function GET(request: NextRequest) {
  try {
    const businessId = parseInt(request.nextUrl.searchParams.get("businessId") ?? "", 10);
    if (Number.isNaN(businessId)) {
      return Response.json({ error: "Invalid business ID" }, { status: 400 });
    }
    const list = await getBookingsByBusinessId(businessId);
    return Response.json(list);
  } catch {
    return Response.json({ error: "Failed to fetch bookings" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validatedData = insertBookingSchema.parse(body);
    const booking = await createBooking(validatedData);
    return Response.json(booking);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return Response.json(
        { error: "Invalid booking data", details: error.errors },
        { status: 400 }
      );
    }
    return Response.json({ error: "Failed to create booking" }, { status: 500 });
  }
}
