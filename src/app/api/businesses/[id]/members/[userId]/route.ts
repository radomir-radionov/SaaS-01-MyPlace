import { NextRequest } from "next/server";
import { patchBusinessMemberBodySchema } from "@/domains/business/schemas/membership";
import {
  removeBusinessMember,
  updateBusinessMemberRole,
} from "@/domains/business/server/membership";
import { requireBusinessMember } from "@/app/api/_lib/business-member-auth";
import { z } from "zod";

type RouteContext = { params: Promise<{ id: string; userId: string }> };

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const { id, userId: targetUserId } = await context.params;
    const businessId = parseInt(id, 10);
    if (Number.isNaN(businessId)) {
      return Response.json({ error: "Invalid business ID" }, { status: 400 });
    }
    const authz = await requireBusinessMember(businessId, "admin");
    if (!authz.ok) return authz.response;

    const body = await request.json();
    const { role } = patchBusinessMemberBodySchema.parse(body);
    const member = await updateBusinessMemberRole(businessId, targetUserId, role);
    return Response.json({ member });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return Response.json(
        { error: "Invalid body", details: error.issues },
        { status: 400 },
      );
    }
    if (error instanceof Error) {
      if (error.message === "MEMBER_NOT_FOUND") {
        return Response.json({ error: "Member not found" }, { status: 404 });
      }
      if (error.message === "LAST_ADMIN") {
        return Response.json(
          { error: "At least one admin is required for this business." },
          { status: 400 },
        );
      }
    }
    return Response.json({ error: "Failed to update member" }, { status: 500 });
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const { id, userId: targetUserId } = await context.params;
    const businessId = parseInt(id, 10);
    if (Number.isNaN(businessId)) {
      return Response.json({ error: "Invalid business ID" }, { status: 400 });
    }
    const authz = await requireBusinessMember(businessId, "admin");
    if (!authz.ok) return authz.response;

    await removeBusinessMember(businessId, targetUserId);
    return Response.json({ success: true });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "MEMBER_NOT_FOUND") {
        return Response.json({ error: "Member not found" }, { status: 404 });
      }
      if (error.message === "LAST_ADMIN") {
        return Response.json(
          { error: "Cannot remove the last admin." },
          { status: 400 },
        );
      }
    }
    return Response.json({ error: "Failed to remove member" }, { status: 500 });
  }
}
