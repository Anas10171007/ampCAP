import type { BillingCycle } from "./cycle";
import { getBillingCycle } from "./cycle";
import { forecastKwh, roundKwh } from "./forecast";
import { ensureFixedThreshold } from "./household";
import { prisma } from "./prisma";
import { sendPushToHousehold } from "./push";
import { processThresholdCrossings } from "./threshold-alerts";

export type ForecastSnapshot = {
  cycle: BillingCycle;
  forecastKwh: number;
};

/**
 * Captures the cycle and forecast *before* a mutation changes appliances.
 * Uses the same rounding as GET /api/dashboard so crossing decisions match the
 * forecast the household actually sees.
 */
export async function readForecastSnapshot(
  household: { id: string; cycleStartDay: number },
  now: Date = new Date(),
): Promise<ForecastSnapshot> {
  const cycle = getBillingCycle(now, household.cycleStartDay);
  const appliances = await prisma.appliance.findMany({
    where: { householdId: household.id },
    select: { wattage: true, hoursPerDay: true },
  });

  return {
    cycle,
    forecastKwh: roundKwh(forecastKwh(appliances, cycle.days), 2),
  };
}

async function readForecastForCycle(
  householdId: string,
  cycle: BillingCycle,
): Promise<number> {
  const appliances = await prisma.appliance.findMany({
    where: { householdId },
    select: { wattage: true, hoursPerDay: true },
  });
  return roundKwh(forecastKwh(appliances, cycle.days), 2);
}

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
 * Call immediately after a mutation. Compares the pre-mutation snapshot with
 * the recomputed forecast and notifies once per crossed threshold per cycle.
 * Alerting errors are logged and never fail an otherwise successful mutation.
 */
export async function notifyThresholdCrossingsAfterMutation({
  household,
  before,
}: {
  household: { id: string; cycleStartDay: number };
  before: ForecastSnapshot;
}): Promise<string[]> {
  try {
    const afterForecastKwh = await readForecastForCycle(
      household.id,
      before.cycle,
    );
    if (afterForecastKwh <= before.forecastKwh) return [];

    await ensureFixedThreshold(household.id);
    const thresholds = await prisma.threshold.findMany({
      where: { householdId: household.id },
      select: { id: true, label: true, unitValue: true },
    });

    return await processThresholdCrossings({
      thresholds,
      cycleStart: before.cycle.start,
      beforeForecastKwh: before.forecastKwh,
      afterForecastKwh,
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
