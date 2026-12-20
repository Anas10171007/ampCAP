import type { BillingCycle } from "./cycle";
import { getDayOfCycle, resolveBillingCycle } from "./cycle";
import { forecastKwh as calculateForecastKwh, roundKwh } from "./forecast";
import { ensureFixedThreshold } from "./household";
import { prisma } from "./prisma";
import { sendPushToHousehold } from "./push";
import { processEligibleThresholds } from "./threshold-alerts";

async function claimThresholdNotification(
  thresholdId: string,
  cycleStart: Date,
): Promise<boolean> {
  const result = await prisma.thresholdNotification.createMany({
    data: [{ thresholdId, cycleStart }],
    skipDuplicates: true,
  });
  return result.count === 1;
}

/**
 * Checks every threshold against the current cycle day and projected daily
 * rate. Safe to call from dashboard loads and mutations: the notification claim
 * makes repeated checks no-ops once a threshold has fired this cycle.
 */
export async function notifyEligibleThresholds({
  household,
  cycle,
  forecastKwh,
  now = new Date(),
}: {
  household: {
    id: string;
    cycleStartDay: number;
    cycleStartDate?: Date | null;
  };
  cycle: BillingCycle;
  forecastKwh: number;
  now?: Date;
}): Promise<string[]> {
  try {
    await ensureFixedThreshold(household.id);
    const thresholds = await prisma.threshold.findMany({
      where: { householdId: household.id },
      select: { id: true, label: true, unitValue: true },
    });

    return await processEligibleThresholds({
      thresholds,
      cycleStart: cycle.start,
      forecastKwh,
      cycleDays: cycle.days,
      currentDayOfCycle: getDayOfCycle(now, cycle),
      claim: claimThresholdNotification,
      send: async (payload) => {
        await sendPushToHousehold(household.id, payload);
      },
    });
  } catch (error) {
    console.error(
      "Threshold alert check failed.",
      error instanceof Error ? error.message : "Unknown error",
    );
    return [];
  }
}

/**
 * Call immediately after an appliance mutation (and after reading creation).
 * Recomputes the current cycle and forecast, then applies the same day-based
 * eligibility check used by dashboard loads.
 */
export async function notifyEligibleThresholdsAfterMutation({
  household,
  now = new Date(),
}: {
  household: {
    id: string;
    cycleStartDay: number;
    cycleStartDate?: Date | null;
  };
  now?: Date;
}): Promise<string[]> {
  try {
    const cycle = resolveBillingCycle(now, household);
    const appliances = await prisma.appliance.findMany({
      where: { householdId: household.id },
      select: { wattage: true, hoursPerDay: true },
    });
    const forecastKwh = roundKwh(
      calculateForecastKwh(appliances, cycle.days),
      2,
    );

    return await notifyEligibleThresholds({
      household,
      cycle,
      forecastKwh,
      now,
    });
  } catch (error) {
    console.error(
      "Threshold alert check failed.",
      error instanceof Error ? error.message : "Unknown error",
    );
    return [];
  }
}
