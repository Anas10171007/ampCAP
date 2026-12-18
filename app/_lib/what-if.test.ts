import { describe, expect, it } from "vitest";
import {
  cloneScenarioAppliances,
  forecastDifference,
  projectScenarioKwh,
  type ScenarioAppliance,
} from "./what-if";

const APPLIANCES: ScenarioAppliance[] = [
  {
    id: "fridge",
    name: "Refrigerator",
    category: "Kitchen",
    wattage: 180,
    hoursPerDay: 24,
  },
  {
    id: "ac",
    name: "AC",
    category: null,
    wattage: 2200,
    hoursPerDay: 8,
  },
];

describe("what-if scenario calculations", () => {
  it("uses the dashboard forecast formula over the current cycle days", () => {
    // Daily: 180 × 24 + 2200 × 8 = 21,920 Wh.
    expect(projectScenarioKwh(APPLIANCES, 31)).toBe(679.52);
    expect(projectScenarioKwh(APPLIANCES, 30)).toBe(657.6);
  });

  it("returns zero for an empty scenario", () => {
    expect(projectScenarioKwh([], 31)).toBe(0);
  });

  it("calculates the difference against the current forecast", () => {
    expect(forecastDifference(724.72, 679.52)).toBe(45.2);
    expect(forecastDifference(600, 679.52)).toBe(-79.52);
    expect(forecastDifference(679.52, 679.52)).toBe(0);
  });

  it("clones the baseline so edits do not mutate the real snapshot", () => {
    const clone = cloneScenarioAppliances(APPLIANCES);
    clone[0].wattage = 250;

    expect(APPLIANCES[0].wattage).toBe(180);
    expect(clone).not.toBe(APPLIANCES);
    expect(clone[0]).not.toBe(APPLIANCES[0]);
  });
});
