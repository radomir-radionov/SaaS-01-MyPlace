import { NextRequest } from "next/server";
import {
  addBusinessMemberBodySchema,
} from "@/domains/business/schemas/membership";
import {
  insertBusinessMember,
  listMembersForBusiness,
} from "@/domains/business/server/membership";
import { getInviteMemberRoleForUser } from "@/domains/auth/server/invite-member-role";
import { requireBusinessMember } from "@/app/api/_lib/business-member-auth";
import { z } from "zod";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const businessId = parseInt(id, 10);
    if (Number.isNaN(businessId)) {
      return Response.json({ error: "Invalid business ID" }, { status: 400 });
    }
    const authz = await requireBusinessMember(businessId, "viewer");
    if (!authz.ok) return authz.response;
    const members = await listMembersForBusiness(businessId);
    return Response.json({ members });
  } catch {
    return Response.json({ error: "Failed to list members" }, { status: 500 });
  }
}

export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const businessId = parseInt(id, 10);
    if (Number.isNaN(businessId)) {
      return Response.json({ error: "Invalid business ID" }, { status: 400 });
    }
    const authz = await requireBusinessMember(businessId, "admin");
    if (!authz.ok) return authz.response;

    const body = await request.json();
    const { userId } = addBusinessMemberBodySchema.parse(body);
    const role = await getInviteMemberRoleForUser(userId);

    const member = await insertBusinessMember(userId, businessId, role);
    return Response.json({ member });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return Response.json(
        { error: "Invalid member data", details: error.issues },
        { status: 400 },
      );
    }
    if (error instanceof Error && error.message === "MEMBER_ALREADY_EXISTS") {
      return Response.json({ error: "User is already a member." }, { status: 409 });
    }
    return Response.json({ error: "Failed to add member" }, { status: 500 });
  }
}
