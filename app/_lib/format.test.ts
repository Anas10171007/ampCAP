import { describe, expect, it } from "vitest";
import { formatThresholdCountdown } from "./format";

const base = {
  label: "Non-protected tariff cliff",
  predictedCrossingDay: 20,
  proximity: {
    remainingKwh: 50,
    percentOfThreshold: 75,
    exceeded: false,
  },
};

describe("formatThresholdCountdown", () => {
  it("shows days until the threshold at the current pace", () => {
    expect(formatThresholdCountdown(base)).toBe(
      "20 days until Non-protected tariff cliff at current pace",
    );
  });

  it("rounds a fractional crossing day up to the day the alert becomes eligible", () => {
    expect(
      formatThresholdCountdown({ ...base, predictedCrossingDay: 10.2 }),
    ).toBe("11 days until Non-protected tariff cliff at current pace");
  });

  it("uses the singular day label for a one-day crossing", () => {
    expect(
      formatThresholdCountdown({ ...base, predictedCrossingDay: 1 }),
    ).toBe("1 day until Non-protected tariff cliff at current pace");
  });

  it("reports already over this cycle when the forecast exceeds the threshold", () => {
    expect(
      formatThresholdCountdown({
        ...base,
        predictedCrossingDay: 8.05,
        proximity: { ...base.proximity, remainingKwh: -20, exceeded: true },
      }),
    ).toBe("Already over this cycle");
  });

  it("returns a neutral message when there is no daily use to project", () => {
    expect(
      formatThresholdCountdown({ ...base, predictedCrossingDay: null }),
    ).toBe("No daily use projected.");
  });
});
