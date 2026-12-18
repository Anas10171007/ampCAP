import { getHousehold } from "@/app/_lib/household";
import { prisma } from "@/app/_lib/prisma";
import { notifyThresholdCrossingsAfterMutation } from "@/app/_lib/threshold-alerts-server";
import { readForecastSnapshot } from "@/app/_lib/threshold-alerts-server";
import {
  parseApplianceCreate,
  readJsonObject,
} from "@/app/_lib/validation";

export async function GET() {
  const household = await getHousehold();
  const appliances = await prisma.appliance.findMany({
    where: { householdId: household.id },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
  });
  return Response.json({ appliances });
}

export async function POST(request: Request) {
  const body = await readJsonObject(request);
  if (!body.ok) {
    return Response.json({ error: body.error }, { status: 400 });
  }

  const parsed = parseApplianceCreate(body.value);
  if (!parsed.ok) {
    return Response.json({ error: parsed.error }, { status: 400 });
  }

  const household = await getHousehold();
  const before = await readForecastSnapshot(household);
  const appliance = await prisma.appliance.create({
    data: { householdId: household.id, ...parsed.value },
  });

  await notifyThresholdCrossingsAfterMutation({ household, before });

  return Response.json({ appliance }, { status: 201 });
}
