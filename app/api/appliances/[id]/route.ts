import { getHouseholdForRequest } from "@/app/_lib/household";
import { prisma } from "@/app/_lib/prisma";
import { notifyEligibleThresholdsAfterMutation } from "@/app/_lib/threshold-alerts-server";
import {
  parseApplianceUpdate,
  readJsonObject,
} from "@/app/_lib/validation";

export async function PATCH(
  request: Request,
  ctx: RouteContext<"/api/appliances/[id]">,
) {
  const household = await getHouseholdForRequest();
  const { id } = await ctx.params;

  const existing = await prisma.appliance.findFirst({
    where: { id, householdId: household.id },
  });
  if (!existing) {
    return Response.json({ error: "Appliance not found." }, { status: 404 });
  }

  const body = await readJsonObject(request);
  if (!body.ok) {
    return Response.json({ error: body.error }, { status: 400 });
  }

  const parsed = parseApplianceUpdate(body.value);
  if (!parsed.ok) {
    return Response.json({ error: parsed.error }, { status: 400 });
  }

  const appliance = await prisma.appliance.update({
    where: { id: existing.id },
    data: parsed.value,
  });

  await notifyEligibleThresholdsAfterMutation({ household });

  return Response.json({ appliance });
}

export async function DELETE(
  _request: Request,
  ctx: RouteContext<"/api/appliances/[id]">,
) {
  const household = await getHouseholdForRequest();
  const { id } = await ctx.params;

  const result = await prisma.appliance.deleteMany({
    where: { id, householdId: household.id },
  });
  if (result.count === 0) {
    return Response.json({ error: "Appliance not found." }, { status: 404 });
  }

  await notifyEligibleThresholdsAfterMutation({ household });

  return Response.json({ ok: true });
}
