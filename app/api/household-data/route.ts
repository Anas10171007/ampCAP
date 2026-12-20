import { resolveBillingCycle } from "@/app/_lib/cycle";
import { getHouseholdForRequest } from "@/app/_lib/household";
import { prisma } from "@/app/_lib/prisma";
import { getSampleAppliances, getSampleReadings } from "@/app/_lib/sample-data";
import { notifyEligibleThresholdsAfterMutation } from "@/app/_lib/threshold-alerts-server";

/**
 * Seeds the current cookie household with sample appliances and readings.
 * Refuses to run when the household already has appliances or readings.
 */
export async function POST() {
  const household = await getHouseholdForRequest();

  const [applianceCount, readingCount] = await Promise.all([
    prisma.appliance.count({ where: { householdId: household.id } }),
    prisma.meterReading.count({ where: { householdId: household.id } }),
  ]);

  if (applianceCount > 0 || readingCount > 0) {
    return Response.json(
      {
        error:
          "Clear this household's appliances and readings before loading sample data.",
      },
      { status: 409 },
    );
  }

  const now = new Date();
  const cycle = resolveBillingCycle(now, household);
  const appliances = getSampleAppliances();
  const readings = getSampleReadings(cycle, now);

  await prisma.$transaction([
    prisma.appliance.createMany({
      data: appliances.map((appliance) => ({
        householdId: household.id,
        ...appliance,
      })),
    }),
    prisma.meterReading.createMany({
      data: readings.map((reading) => ({
        householdId: household.id,
        value: reading.value,
        loggedAt: reading.loggedAt,
      })),
    }),
  ]);

  await notifyEligibleThresholdsAfterMutation({ household, now });

  return Response.json({ ok: true }, { status: 201 });
}

/**
 * Clears appliances and meter readings for the current cookie household only.
 */
export async function DELETE() {
  const household = await getHouseholdForRequest();

  await prisma.$transaction([
    prisma.appliance.deleteMany({ where: { householdId: household.id } }),
    prisma.meterReading.deleteMany({ where: { householdId: household.id } }),
  ]);

  return Response.json({ ok: true });
}
