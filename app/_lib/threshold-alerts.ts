import { formatKwh } from "./format";
import { thresholdProximity } from "./forecast";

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

/**
 * A threshold crosses only when the forecast was at or below its limit before
 * the change and is strictly above it after the change. This mirrors
 * `thresholdProximity(...).exceeded` flipping from false to true.
 */
export function crossedThresholds<T extends AlertThreshold>(
  beforeForecastKwh: number,
  afterForecastKwh: number,
  thresholds: readonly T[],
): T[] {
  return thresholds.filter((threshold) => {
    const wasExceeded = thresholdProximity(
      beforeForecastKwh,
      threshold.unitValue,
    ).exceeded;
    const isExceeded = thresholdProximity(
      afterForecastKwh,
      threshold.unitValue,
    ).exceeded;
    return !wasExceeded && isExceeded;
  });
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
    url: "/",
  };
}

/**
 * Claims and sends at most one alert per crossed threshold per cycle. Claiming
 * is a separate step so the database can atomically reject duplicate alerts
 * when two mutations cross the same threshold concurrently.
 */
export async function processThresholdCrossings({
  thresholds,
  cycleStart,
  beforeForecastKwh,
  afterForecastKwh,
  claim,
  send,
}: {
  thresholds: readonly AlertThreshold[];
  cycleStart: Date;
  beforeForecastKwh: number;
  afterForecastKwh: number;
  claim: ThresholdAlertClaim;
  send: ThresholdAlertSender;
}): Promise<string[]> {
  const crossed = crossedThresholds(
    beforeForecastKwh,
    afterForecastKwh,
    thresholds,
  );
  const notifiedThresholdIds: string[] = [];

  for (const threshold of crossed) {
    const claimed = await claim(threshold.id, cycleStart);
    if (!claimed) continue;

    notifiedThresholdIds.push(threshold.id);
    const payload = thresholdAlertPayload(
      threshold,
      afterForecastKwh,
      cycleStart,
    );

    try {
      await send(payload);
    } catch {
      // Delivery is best-effort once the crossing is recorded; one failed
      // send must not block the mutation or alerts for other thresholds.
    }
  }

  return notifiedThresholdIds;
}
