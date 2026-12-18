import { getHousehold } from "@/app/_lib/household";
import { prisma } from "@/app/_lib/prisma";
import {
  notifyThresholdCrossingsAfterMutation,
  readForecastSnapshot,
} from "@/app/_lib/threshold-alerts-server";
import {
  parseMeterReadingCreate,
  readJsonObject,
} from "@/app/_lib/validation";

export async function GET() {
  const household = await getHousehold();
  const readings = await prisma.meterReading.findMany({
    where: { householdId: household.id },
    orderBy: [{ loggedAt: "desc" }, { id: "desc" }],
  });
  return Response.json({ readings });
}

export async function POST(request: Request) {
  const body = await readJsonObject(request);
  if (!body.ok) {
    return Response.json({ error: body.error }, { status: 400 });
  }

  const parsed = parseMeterReadingCreate(body.value);
  if (!parsed.ok) {
    return Response.json({ error: parsed.error }, { status: 400 });
  }

  const household = await getHousehold();
  const before = await readForecastSnapshot(household);
  const reading = await prisma.meterReading.create({
    data: {
      householdId: household.id,
      value: parsed.value.value,
      ...(parsed.value.loggedAt ? { loggedAt: parsed.value.loggedAt } : {}),
    },
  });

  // Readings do not feed the forecast, so this check is a no-op today. It is
  // wired in so every reading/appliance mutation shares the same trigger path.
  await notifyThresholdCrossingsAfterMutation({ household, before });

  return Response.json({ reading }, { status: 201 });
}
