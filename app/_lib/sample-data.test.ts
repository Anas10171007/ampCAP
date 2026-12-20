import { describe, expect, it } from "vitest";
import { APPLIANCE_LIBRARY } from "./appliance-library";
import {
  getBillingCycle,
  getManualBillingCycle,
  parsePktDateInput,
} from "./cycle";
import { forecastKwh, roundKwh } from "./forecast";
import {
  getSampleAppliances,
  getSampleReadings,
  SAMPLE_APPLIANCE_IDS,
} from "./sample-data";

describe("getSampleAppliances", () => {
  it("uses 5-8 appliances from the locked quick-add library", () => {
    const samples = getSampleAppliances();
    expect(samples.length).toBeGreaterThanOrEqual(5);
    expect(samples.length).toBeLessThanOrEqual(8);
    expect(samples).toHaveLength(SAMPLE_APPLIANCE_IDS.length);

    const library = new Map(APPLIANCE_LIBRARY.map((item) => [item.name, item]));
    for (const sample of samples) {
      const match = library.get(sample.name);
      expect(match, `missing library item for ${sample.name}`).toBeDefined();
      expect(sample.wattage).toBe(match!.wattage);
      expect(sample.hoursPerDay).toBe(match!.hoursPerDay);
      expect(sample.category).toBeNull();
    }

    expect(new Set(samples.map((sample) => sample.name)).size).toBe(
      samples.length,
    );
  });

  it("projects meaningfully near or over the 200-unit threshold for 28-31 day cycles", () => {
    const samples = getSampleAppliances();

    expect(roundKwh(forecastKwh(samples, 31), 2)).toBe(221.5);
    expect(roundKwh(forecastKwh(samples, 30), 2)).toBe(214.35);
    expect(roundKwh(forecastKwh(samples, 28), 2)).toBe(200.06);

    for (const days of [28, 29, 30, 31]) {
      const forecast = forecastKwh(samples, days);
      expect(forecast).toBeGreaterThan(200);
      expect(forecast).toBeLessThan(230);
    }
  });
});

describe("getSampleReadings", () => {
  it("places two distinct readings inside the current automatic cycle", () => {
    const now = new Date("2026-12-18T06:00:00.000Z");
    const cycle = getBillingCycle(now, 1);
    const readings = getSampleReadings(cycle, now);

    expect(readings).toHaveLength(2);
    expect(readings[0].value).toBeLessThan(readings[1].value);

    for (const reading of readings) {
      expect(reading.loggedAt.getTime()).toBeGreaterThanOrEqual(
        cycle.start.getTime(),
      );
      expect(reading.loggedAt.getTime()).toBeLessThan(cycle.end.getTime());
      expect(reading.loggedAt.getTime()).toBeLessThanOrEqual(now.getTime());
    }
    expect(readings[0].loggedAt.getTime()).toBeLessThan(
      readings[1].loggedAt.getTime(),
    );
  });

  it("keeps readings inside an overdue manual cycle when it has ended", () => {
    const start = parsePktDateInput("2026-11-05")!;
    const cycle = getManualBillingCycle(start);
    const now = new Date("2027-02-15T06:00:00.000Z");
    const readings = getSampleReadings(cycle, now);

    for (const reading of readings) {
      expect(reading.loggedAt.getTime()).toBeGreaterThanOrEqual(
        cycle.start.getTime(),
      );
      expect(reading.loggedAt.getTime()).toBeLessThan(cycle.end.getTime());
    }
    expect(readings[0].loggedAt.getTime()).toBeLessThan(
      readings[1].loggedAt.getTime(),
    );
  });

  it("keeps both readings in the past when the cycle just started", () => {
    const cycle = getBillingCycle(new Date("2026-12-20T06:00:00.000Z"), 1);
    const now = new Date(cycle.start.getTime() + 60_000);
    const readings = getSampleReadings(cycle, now);

    expect(readings[0].loggedAt.getTime()).toBeGreaterThanOrEqual(
      cycle.start.getTime(),
    );
    expect(readings[1].loggedAt.getTime()).toBeLessThanOrEqual(now.getTime());
    expect(readings[0].loggedAt.getTime()).toBeLessThan(
      readings[1].loggedAt.getTime(),
    );
  });
});
