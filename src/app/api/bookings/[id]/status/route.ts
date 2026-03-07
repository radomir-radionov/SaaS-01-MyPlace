import { NextRequest } from "next/server";
import { updateBookingStatus } from "@/lib/storage";

type RouteContext = { params: Promise<{ id: string }> };

export async function PUT(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const numId = parseInt(id, 10);
    if (Number.isNaN(numId)) {
      return Response.json({ error: "Invalid booking ID" }, { status: 400 });
    }
    const body = await request.json();
    const { status } = body as { status?: string };
    if (!status || typeof status !== "string") {
      return Response.json({ error: "Invalid status value" }, { status: 400 });
    }
    const booking = await updateBookingStatus(numId, status);
    return Response.json(booking);
  } catch {
    return Response.json({ error: "Failed to update booking status" }, { status: 500 });
  }
}
