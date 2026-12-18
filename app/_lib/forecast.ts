export type ApplianceUsage = {
  wattage: number;
  hoursPerDay: number;
};

/**
 * Projected consumption for a billing cycle, in kWh:
 *
 *   sum(wattage × hoursPerDay × daysInCycle) / 1000
 *
 * Driven purely by the appliance list. Meter readings are not an input.
 */
export function forecastKwh(
  appliances: readonly ApplianceUsage[],
  daysInCycle: number,
): number {
  if (!Number.isFinite(daysInCycle) || daysInCycle < 0) {
    throw new RangeError("daysInCycle must be a non-negative finite number");
  }

  let wattHoursPerDay = 0;
  for (const appliance of appliances) {
    if (!Number.isFinite(appliance.wattage) || appliance.wattage < 0) {
      throw new RangeError("appliance wattage must be a non-negative number");
    }
    if (!Number.isFinite(appliance.hoursPerDay) || appliance.hoursPerDay < 0) {
      throw new RangeError("appliance hoursPerDay must be a non-negative number");
    }
    wattHoursPerDay += appliance.wattage * appliance.hoursPerDay;
  }

  return (wattHoursPerDay * daysInCycle) / 1000;
}

export function roundKwh(value: number, decimals = 2): number {
  const factor = 10 ** decimals;
  // Nudge by a magnitude-relative epsilon so values that are mathematically
  // exact halves (e.g. 107.75%) do not round down from binary representation
  // error.
  const nudged = value + Math.sign(value || 1) * Number.EPSILON * Math.max(1, Math.abs(value));
  return Math.round(nudged * factor) / factor;
}

export type ThresholdProximity = {
  /** Units left before the threshold; negative once the forecast exceeds it. */
  remainingKwh: number;
  /** Forecast as a percentage of the threshold, one decimal. */
  percentOfThreshold: number;
  /** True only when the forecast is strictly above the threshold. */
  exceeded: boolean;
};

export function thresholdProximity(
  forecast: number,
  unitValue: number,
): ThresholdProximity {
  if (!Number.isFinite(unitValue) || unitValue <= 0) {
    throw new RangeError("unitValue must be a positive number");
  }

  return {
    remainingKwh: roundKwh(unitValue - forecast, 2),
    percentOfThreshold: roundKwh((forecast * 100) / unitValue, 1),
    exceeded: forecast > unitValue,
  };
}
