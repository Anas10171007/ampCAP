import { describe, expect, it } from "vitest";
import { forecastKwh, roundKwh, thresholdProximity } from "./forecast";

describe("forecastKwh", () => {
  it("returns 0 for an empty appliance list", () => {
    expect(forecastKwh([], 31)).toBe(0);
  });

  it("projects a refrigerator running 24 h/day over a 31-day cycle", () => {
    // 180 W × 24 h × 31 days = 133,920 Wh = 133.92 kWh
    expect(forecastKwh([{ wattage: 180, hoursPerDay: 24 }], 31)).toBeCloseTo(
      133.92,
      10,
    );
  });

  it("sums mixed appliances over a 30-day cycle", () => {
    const appliances = [
      { wattage: 1300, hoursPerDay: 6 }, // Split AC 1-ton × 2
      { wattage: 1300, hoursPerDay: 6 },
      { wattage: 18, hoursPerDay: 6 }, // LED tube light × 4
      { wattage: 18, hoursPerDay: 6 },
      { wattage: 18, hoursPerDay: 6 },
      { wattage: 18, hoursPerDay: 6 },
      { wattage: 180, hoursPerDay: 24 }, // Refrigerator
    ];
    // Daily: 15,600 + 432 + 4,320 = 20,352 Wh → 30 days = 610,560 Wh = 610.56 kWh
    expect(forecastKwh(appliances, 30)).toBeCloseTo(610.56, 10);
  });

  it("handles fractional daily hours", () => {
    // Clothes iron 1100 W × 0.3 h = 330 Wh/day × 31 days = 10.23 kWh
    expect(
      forecastKwh([{ wattage: 1100, hoursPerDay: 0.3 }], 31),
    ).toBeCloseTo(10.23, 10);
  });

  it("scales linearly with the number of days in the cycle", () => {
    const waterMotor = [{ wattage: 2000, hoursPerDay: 1 }]; // 2 kWh/day
    expect(forecastKwh(waterMotor, 28)).toBeCloseTo(56, 10);
    expect(forecastKwh(waterMotor, 31)).toBeCloseTo(62, 10);
  });

  it("rejects negative or non-finite inputs", () => {
    expect(() =>
      forecastKwh([{ wattage: -1, hoursPerDay: 1 }], 30),
    ).toThrow(RangeError);
    expect(() =>
      forecastKwh([{ wattage: 100, hoursPerDay: Number.NaN }], 30),
    ).toThrow(RangeError);
    expect(() => forecastKwh([], -1)).toThrow(RangeError);
  });
});

describe("roundKwh", () => {
  it("rounds to two decimals by default", () => {
    expect(roundKwh(10.234)).toBe(10.23);
    expect(roundKwh(133.92)).toBe(133.92);
  });
});

describe("thresholdProximity", () => {
  it("reports units remaining below the threshold", () => {
    expect(thresholdProximity(150, 200)).toEqual({
      remainingKwh: 50,
      percentOfThreshold: 75,
      exceeded: false,
    });
  });

  it("treats exactly hitting the threshold as not exceeded", () => {
    expect(thresholdProximity(200, 200)).toEqual({
      remainingKwh: 0,
      percentOfThreshold: 100,
      exceeded: false,
    });
  });

  it("reports a negative remainder once the forecast is over", () => {
    expect(thresholdProximity(215.5, 200)).toEqual({
      remainingKwh: -15.5,
      percentOfThreshold: 107.8,
      exceeded: true,
    });
  });

  it("rejects a non-positive threshold", () => {
    expect(() => thresholdProximity(100, 0)).toThrow(RangeError);
  });
});
