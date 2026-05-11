import { NextRequest } from "next/server";
import { insertServiceSchema } from "@/domains/business/schemas";
import { getServiceById, updateService, deleteService } from "@/domains/business/server";
import { z } from "zod";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const numId = parseInt(id, 10);
    if (Number.isNaN(numId)) {
      return Response.json({ error: "Invalid service ID" }, { status: 400 });
    }
    const service = await getServiceById(numId);
    if (!service) {
      return Response.json({ error: "Service not found" }, { status: 404 });
    }
    return Response.json(service);
  } catch {
    return Response.json({ error: "Failed to fetch service" }, { status: 500 });
  }
}

export async function PUT(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const numId = parseInt(id, 10);
    if (Number.isNaN(numId)) {
      return Response.json({ error: "Invalid service ID" }, { status: 400 });
    }
    const body = await request.json();
    const updates = insertServiceSchema.partial().parse(body);
    const service = await updateService(numId, updates);
    return Response.json(service);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return Response.json(
        { error: "Invalid service data", details: error.errors },
        { status: 400 }
      );
    }
    return Response.json({ error: "Failed to update service" }, { status: 500 });
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const numId = parseInt(id, 10);
    if (Number.isNaN(numId)) {
      return Response.json({ error: "Invalid service ID" }, { status: 400 });
    }
    await deleteService(numId);
    return Response.json({ success: true });
  } catch {
    return Response.json({ error: "Failed to delete service" }, { status: 500 });
  }
}
