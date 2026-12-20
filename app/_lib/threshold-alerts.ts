import { formatKwh } from "./format";

export type AlertThreshold = {
  id: string;
  label: string;
  unitValue: number;
};

export type ThresholdAlertPayload = {
  title: string;
  body: string;
  tag: string;
  url: string;
};

export type ThresholdAlertClaim = (
  thresholdId: string,
  cycleStart: Date,
) => Promise<boolean>;

export type ThresholdAlertSender = (
  payload: ThresholdAlertPayload,
) => Promise<void>;

/** Projected kWh per day across the billing cycle. Zero when there is no use. */
export function dailyRateKwh(forecastKwh: number, cycleDays: number): number {
  if (
    !Number.isFinite(forecastKwh) ||
    forecastKwh <= 0 ||
    !Number.isFinite(cycleDays) ||
    cycleDays <= 0
  ) {
    return 0;
  }
  return forecastKwh / cycleDays;
}

/**
 * Day of the cycle on which the current projected daily rate reaches a
 * threshold. Returns null when the daily rate is zero, so nothing is eligible
 * and callers never divide by zero.
 */
export function predictedCrossingDay(
  unitValue: number,
  forecastKwh: number,
  cycleDays: number,
): number | null {
  const dailyRate = dailyRateKwh(forecastKwh, cycleDays);
  if (dailyRate === 0) return null;
  return unitValue / dailyRate;
}

/**
 * A threshold becomes eligible on the day its projected crossing day arrives,
 * not when the forecast total first exceeds the threshold. This keeps several
 * thresholds from firing together after one large appliance edit.
 */
export function eligibleThresholds<T extends AlertThreshold>({
  thresholds,
  forecastKwh,
  cycleDays,
  currentDayOfCycle,
}: {
  thresholds: readonly T[];
  forecastKwh: number;
  cycleDays: number;
  currentDayOfCycle: number;
}): T[] {
  const dailyRate = dailyRateKwh(forecastKwh, cycleDays);
  if (dailyRate === 0 || !Number.isFinite(currentDayOfCycle)) return [];

  return thresholds.filter(
    (threshold) => currentDayOfCycle >= threshold.unitValue / dailyRate,
  );
}

export function thresholdAlertPayload(
  threshold: AlertThreshold,
  forecastKwh: number,
  cycleStart: Date,
): ThresholdAlertPayload {
  return {
    title: `Forecast above ${threshold.label}`,
    body: `Projected use this cycle is ${formatKwh(forecastKwh)} kWh, above the ${threshold.unitValue} kWh limit.`,
    tag: `ampcap-threshold-${threshold.id}-${cycleStart.getTime()}`,
    url: "/dashboard",
  };
}

/**
 * Claims and sends at most one alert per eligible threshold per cycle. Claiming
 * is a separate step so the database can atomically reject duplicate alerts
 * when dashboard loads and mutations check the same day concurrently.
 */
export async function processEligibleThresholds({
  thresholds,
  cycleStart,
  forecastKwh,
  cycleDays,
  currentDayOfCycle,
  claim,
  send,
}: {
  thresholds: readonly AlertThreshold[];
  cycleStart: Date;
  forecastKwh: number;
  cycleDays: number;
  currentDayOfCycle: number;
  claim: ThresholdAlertClaim;
  send: ThresholdAlertSender;
}): Promise<string[]> {
  const eligible = eligibleThresholds({
    thresholds,
    forecastKwh,
    cycleDays,
    currentDayOfCycle,
  });
  const notifiedThresholdIds: string[] = [];

  for (const threshold of eligible) {
    const claimed = await claim(threshold.id, cycleStart);
    if (!claimed) continue;

    notifiedThresholdIds.push(threshold.id);
    const payload = thresholdAlertPayload(threshold, forecastKwh, cycleStart);

    try {
      await send(payload);
    } catch {
      // Delivery is best-effort once the eligibility is recorded; one failed
      // send must not block the mutation or alerts for other thresholds.
    }
  }

  return notifiedThresholdIds;
}
