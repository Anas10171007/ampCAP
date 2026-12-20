import { APPLIANCE_LIBRARY } from "./appliance-library";
import type { BillingCycle } from "./cycle";

/**
 * Sample household appliances, all drawn from the locked quick-add library.
 * Combined they project just over the fixed 200-unit threshold for a normal
 * billing cycle (about 221.5 kWh over 31 days, 200.1 kWh over 28 days).
 */
export const SAMPLE_APPLIANCE_IDS = [
  "refrigerator",
  "led-tv-32-42",
  "ceiling-fan",
  "pedestal-fan",
  "washing-machine",
  "clothes-iron",
  "led-bulb",
  "laptop",
] as const;

export const SAMPLE_READING_VALUES = [1200.5, 1268.25] as const;

export type SampleAppliance = {
  name: string;
  category: string | null;
  wattage: number;
  hoursPerDay: number;
};

export type SampleReading = {
  value: number;
  loggedAt: Date;
};

export function getSampleAppliances(): SampleAppliance[] {
  const byId = new Map(APPLIANCE_LIBRARY.map((item) => [item.id, item]));

  return SAMPLE_APPLIANCE_IDS.map((id) => {
    const item = byId.get(id);
    if (!item) {
      throw new Error(`Sample appliance missing from library: ${id}`);
    }
    return {
      name: item.name,
      category: null,
      wattage: item.wattage,
      hoursPerDay: item.hoursPerDay,
    };
  });
}

/**
 * Two readings at different timestamps inside the active cycle, never later
 * than `now`, so a seeded household always meets the good-confidence rule.
 */
export function getSampleReadings(
  cycle: BillingCycle,
  now: Date,
): SampleReading[] {
  const upperBound = Math.min(now.getTime(), cycle.end.getTime());
  const span = Math.max(upperBound - cycle.start.getTime(), 0);
  const first = cycle.start.getTime() + Math.floor(span / 3);
  const second = cycle.start.getTime() + Math.floor((span * 2) / 3);

  return [
    { value: SAMPLE_READING_VALUES[0], loggedAt: new Date(first) },
    { value: SAMPLE_READING_VALUES[1], loggedAt: new Date(second) },
  ];
}
