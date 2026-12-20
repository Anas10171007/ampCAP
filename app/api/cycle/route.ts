import {
  formatPktDateInput,
  isCycleOverdue,
  resolveBillingCycle,
} from "@/app/_lib/cycle";
import { getHouseholdForRequest } from "@/app/_lib/household";
import { prisma } from "@/app/_lib/prisma";
import { notifyEligibleThresholdsAfterMutation } from "@/app/_lib/threshold-alerts-server";
import { parseNewCycle, readJsonObject } from "@/app/_lib/validation";

export async function GET() {
  const household = await getHouseholdForRequest();
  const now = new Date();
  const cycle = resolveBillingCycle(now, household);

  return Response.json(
    {
      meterId: household.meterId,
      meterOwnerName: household.meterOwnerName,
      cycleStartDate: household.cycleStartDate
        ? formatPktDateInput(household.cycleStartDate)
        : null,
      today: formatPktDateInput(now),
      cycle: {
        start: cycle.start.toISOString(),
        end: cycle.end.toISOString(),
        days: cycle.days,
        startDay: household.cycleStartDay,
        overdue: isCycleOverdue(now, cycle),
      },
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(request: Request) {
  const household = await getHouseholdForRequest();
  const now = new Date();
  const activeCycle = resolveBillingCycle(now, household);

  const body = await readJsonObject(request);
  if (!body.ok) {
    return Response.json({ error: body.error }, { status: 400 });
  }

  const parsed = parseNewCycle(body.value, activeCycle, now);
  if (!parsed.ok) {
    return Response.json({ error: parsed.error }, { status: 400 });
  }

  const { cycleStartDate, cycleStartReading, meterId, meterOwnerName } =
    parsed.value;

  const result = await prisma.$transaction(async (tx) => {
    const reading = await tx.meterReading.create({
      data: {
        householdId: household.id,
        value: cycleStartReading,
        loggedAt: cycleStartDate,
        isCycleStart: true,
      },
    });
    const updatedHousehold = await tx.household.update({
      where: { id: household.id },
      data: { cycleStartDate, meterId, meterOwnerName },
    });
    // A backdated manual cycle can share its start instant with an older
    // automatic cycle that already fired alerts. Clear those stale claims so
    // the new cycle gets its own once-per-cycle notification chance.
    await tx.thresholdNotification.deleteMany({
      where: {
        cycleStart: cycleStartDate,
        threshold: { householdId: household.id },
      },
    });
    return { reading, household: updatedHousehold };
  });

  await notifyEligibleThresholdsAfterMutation({
    household: result.household,
    now,
  });

  const cycle = resolveBillingCycle(now, result.household);

  return Response.json(
    {
      reading: result.reading,
      cycle: {
        start: cycle.start.toISOString(),
        end: cycle.end.toISOString(),
        days: cycle.days,
        startDay: result.household.cycleStartDay,
        overdue: isCycleOverdue(now, cycle),
      },
      meterId: result.household.meterId,
      meterOwnerName: result.household.meterOwnerName,
    },
    { status: 201 },
  );
}
