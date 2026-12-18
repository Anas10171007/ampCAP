import type { DashboardCycle } from "./dashboard-types";
import { forecastKwh, roundKwh } from "./forecast";

export type ScenarioAppliance = {
  id: string;
  name: string;
  category: string | null;
  wattage: number;
  hoursPerDay: number;
};

export type ScenarioApplianceInput = {
  name: string;
  category: string | null;
  wattage: number;
  hoursPerDay: number;
};

export type WhatIfBaseline = {
  householdId: string | null;
  cycle: DashboardCycle;
  forecastKwh: number;
  appliances: ScenarioAppliance[];
};

/**
 * The scenario is a plain client-side copy. It shares the dashboard's exact
 * forecast formula and rounding, but never writes back to the real household.
 */
export function cloneScenarioAppliances(
  appliances: readonly ScenarioAppliance[],
): ScenarioAppliance[] {
  return appliances.map((appliance) => ({ ...appliance }));
}

export function projectScenarioKwh(
  appliances: readonly Pick<ScenarioAppliance, "wattage" | "hoursPerDay">[],
  cycleDays: number,
): number {
  return roundKwh(forecastKwh(appliances, cycleDays), 2);
}

export function forecastDifference(
  scenarioForecastKwh: number,
  currentForecastKwh: number,
): number {
  return roundKwh(scenarioForecastKwh - currentForecastKwh, 2);
}
