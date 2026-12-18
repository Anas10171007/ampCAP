import { getHouseholdForRequest } from "@/app/_lib/household";
import { prisma } from "@/app/_lib/prisma";
import { notifyEligibleThresholdsAfterMutation } from "@/app/_lib/threshold-alerts-server";
import {
  parseMeterReadingCreate,
  readJsonObject,
} from "@/app/_lib/validation";

export async function GET() {
  const household = await getHouseholdForRequest();
  const readings = await prisma.meterReading.findMany({
    where: { householdId: household.id },
    orderBy: [{ loggedAt: "desc" }, { id: "desc" }],
  });
  return Response.json({ readings });
}

export async function POST(request: Request) {
  const household = await getHouseholdForRequest();

  const body = await readJsonObject(request);
  if (!body.ok) {
    return Response.json({ error: body.error }, { status: 400 });
  }

  const parsed = parseMeterReadingCreate(body.value);
  if (!parsed.ok) {
    return Response.json({ error: parsed.error }, { status: 400 });
  }

  const reading = await prisma.meterReading.create({
    data: {
      householdId: household.id,
      value: parsed.value.value,
      ...(parsed.value.loggedAt ? { loggedAt: parsed.value.loggedAt } : {}),
    },
  });

  // Readings do not feed the forecast or alert eligibility; they only change
  // confidence. This call keeps the same alert path on every mutation and can
  // still notice a threshold whose predicted day arrived with time passing.
  await notifyEligibleThresholdsAfterMutation({ household });

  return Response.json({ reading }, { status: 201 });
}
