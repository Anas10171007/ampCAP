import { confidenceLevel } from "@/app/_lib/confidence";
import { isCycleOverdue, resolveBillingCycle } from "@/app/_lib/cycle";
import {
  forecastKwh,
  roundKwh,
  thresholdProximity,
} from "@/app/_lib/forecast";
import {
  ensureFixedThreshold,
  getHouseholdContextForRequest,
} from "@/app/_lib/household";
import { prisma } from "@/app/_lib/prisma";
import { predictedCrossingDay } from "@/app/_lib/threshold-alerts";
import { notifyEligibleThresholds } from "@/app/_lib/threshold-alerts-server";

export async function GET() {
  const { household, account } = await getHouseholdContextForRequest();
  const now = new Date();
  await ensureFixedThreshold(household.id);
  const cycle = resolveBillingCycle(now, household);

  const [appliances, meterReadings, thresholds, readingCount] =
    await Promise.all([
      prisma.appliance.findMany({
        where: { householdId: household.id },
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      }),
      prisma.meterReading.findMany({
        where: { householdId: household.id },
        orderBy: [{ loggedAt: "desc" }, { id: "desc" }],
      }),
      prisma.threshold.findMany({
        where: { householdId: household.id },
        orderBy: [{ isFixed: "desc" }, { unitValue: "asc" }, { createdAt: "asc" }],
      }),
      prisma.meterReading.count({
        where: {
          householdId: household.id,
          loggedAt: { gte: cycle.start, lt: cycle.end },
        },
      }),
    ]);

  // Forecast comes from appliances and cycle length only. Meter readings feed
  // the confidence indicator and nothing else.
  const forecast = roundKwh(forecastKwh(appliances, cycle.days), 2);

  // Day-based alert check on dashboard load, so a threshold whose predicted
  // crossing day arrives with time passing can fire without an edit that day.
  await notifyEligibleThresholds({
    household,
    cycle,
    forecastKwh: forecast,
    now,
  });

  return Response.json({
    householdId: household.id,
    account,
    cycle: {
      start: cycle.start.toISOString(),
      end: cycle.end.toISOString(),
      days: cycle.days,
      startDay: household.cycleStartDay,
      overdue: isCycleOverdue(now, cycle),
    },
    forecastKwh: forecast,
    confidence: confidenceLevel(readingCount),
    readingCount,
    appliances,
    meterReadings,
    thresholds: thresholds.map((threshold) => ({
      ...threshold,
      proximity: thresholdProximity(forecast, threshold.unitValue),
      predictedCrossingDay: predictedCrossingDay(
        threshold.unitValue,
        forecast,
        cycle.days,
      ),
    })),
  });
}
