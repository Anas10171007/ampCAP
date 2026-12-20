import { describe, expect, it } from "vitest";
import { resolveBillingCycle } from "./cycle";
import {
  dailyRateKwh,
  eligibleThresholds,
  predictedCrossingDay,
  processEligibleThresholds,
  thresholdAlertPayload,
  type AlertThreshold,
  type ThresholdAlertPayload,
} from "./threshold-alerts";

const FIXED: AlertThreshold = {
  id: "fixed-non-protected-200",
  label: "Non-protected tariff cliff",
  unitValue: 200,
};

const CUSTOM_150: AlertThreshold = {
  id: "custom-150",
  label: "Low target",
  unitValue: 150,
};

const CUSTOM_170: AlertThreshold = {
  id: "custom-170",
  label: "Mid target",
  unitValue: 170,
};

function createClaimStore() {
  const claims = new Set<string>();
  return async (thresholdId: string, cycleStart: Date) => {
    const key = `${thresholdId}@${cycleStart.toISOString()}`;
    if (claims.has(key)) return false;
    claims.add(key);
    return true;
  };
}

describe("dailyRateKwh", () => {
  it("divides the full-cycle forecast by the cycle length", () => {
    expect(dailyRateKwh(300, 30)).toBe(10);
    expect(dailyRateKwh(224.53, 31)).toBeCloseTo(7.2429, 4);
  });

  it("returns zero for zero, negative, or invalid inputs", () => {
    expect(dailyRateKwh(0, 30)).toBe(0);
    expect(dailyRateKwh(-10, 30)).toBe(0);
    expect(dailyRateKwh(Number.NaN, 30)).toBe(0);
    expect(dailyRateKwh(300, 0)).toBe(0);
  });
});

describe("predictedCrossingDay", () => {
  it("maps each threshold to its projected day at the current daily rate", () => {
    expect(predictedCrossingDay(150, 300, 30)).toBe(15);
    expect(predictedCrossingDay(170, 300, 30)).toBe(17);
    expect(predictedCrossingDay(200, 300, 30)).toBe(20);
  });

  it("returns null instead of dividing by a zero daily rate", () => {
    expect(predictedCrossingDay(200, 0, 30)).toBeNull();
    expect(predictedCrossingDay(200, 300, 0)).toBeNull();
  });
});

describe("eligibleThresholds", () => {
  const thresholds = [CUSTOM_150, CUSTOM_170, FIXED];

  it("does not fire all thresholds on the day one edit jumps the forecast past them", () => {
    // A single edit on day 10 raises the forecast from 100 to 300 kWh.
    // At 300 kWh over 30 days, the projected crossings are days 15, 17, 20.
    expect(
      eligibleThresholds({
        thresholds,
        forecastKwh: 300,
        cycleDays: 30,
        currentDayOfCycle: 10,
      }),
    ).toEqual([]);
  });

  it("releases thresholds one by one as their predicted days arrive", () => {
    const eligibleOn = (day: number) =>
      eligibleThresholds({
        thresholds,
        forecastKwh: 300,
        cycleDays: 30,
        currentDayOfCycle: day,
      }).map((threshold) => threshold.id);

    expect(eligibleOn(14)).toEqual([]);
    expect(eligibleOn(15)).toEqual([CUSTOM_150.id]);
    expect(eligibleOn(16)).toEqual([CUSTOM_150.id]);
    expect(eligibleOn(17)).toEqual([CUSTOM_150.id, CUSTOM_170.id]);
    expect(eligibleOn(19)).toEqual([CUSTOM_150.id, CUSTOM_170.id]);
    expect(eligibleOn(20)).toEqual([
      CUSTOM_150.id,
      CUSTOM_170.id,
      FIXED.id,
    ]);
    expect(eligibleOn(30)).toEqual([
      CUSTOM_150.id,
      CUSTOM_170.id,
      FIXED.id,
    ]);
  });

  it("treats the exact predicted day as eligible", () => {
    expect(
      eligibleThresholds({
        thresholds: [CUSTOM_150],
        forecastKwh: 300,
        cycleDays: 30,
        currentDayOfCycle: 15,
      }),
    ).toEqual([CUSTOM_150]);
  });

  it("makes nothing eligible when the daily rate is zero", () => {
    expect(
      eligibleThresholds({
        thresholds,
        forecastKwh: 0,
        cycleDays: 30,
        currentDayOfCycle: 30,
      }),
    ).toEqual([]);
  });

  it("works for custom thresholds without a fixed threshold", () => {
    expect(
      eligibleThresholds({
        thresholds: [CUSTOM_170],
        forecastKwh: 300,
        cycleDays: 30,
        currentDayOfCycle: 17,
      }),
    ).toEqual([CUSTOM_170]);
  });
});

describe("processEligibleThresholds", () => {
  it("fires once per threshold on its predicted day, not all at once", async () => {
    const claim = createClaimStore();
    const sent: ThresholdAlertPayload[] = [];
    const send = async (payload: ThresholdAlertPayload) => {
      sent.push(payload);
    };
    const thresholds = [CUSTOM_150, CUSTOM_170, FIXED];
    const cycleOne = new Date("2026-11-01T00:00:00.000Z");

    const check = (currentDayOfCycle: number) =>
      processEligibleThresholds({
        thresholds,
        cycleStart: cycleOne,
        forecastKwh: 300,
        cycleDays: 30,
        currentDayOfCycle,
        claim,
        send,
      });

    expect(await check(10)).toEqual([]);
    expect(sent).toHaveLength(0);

    expect(await check(15)).toEqual([CUSTOM_150.id]);
    expect(sent).toHaveLength(1);

    // The same threshold stays silent while it is already eligible.
    expect(await check(16)).toEqual([]);
    expect(sent).toHaveLength(1);

    expect(await check(17)).toEqual([CUSTOM_170.id]);
    expect(sent).toHaveLength(2);

    expect(await check(20)).toEqual([FIXED.id]);
    expect(sent).toHaveLength(3);

    expect(await check(25)).toEqual([]);
    expect(sent).toHaveLength(3);
  });

  it("becomes eligible from time passing alone", async () => {
    const claim = createClaimStore();
    const sent: string[] = [];
    const cycleStart = new Date("2026-11-01T00:00:00.000Z");

    const check = (currentDayOfCycle: number) =>
      processEligibleThresholds({
        thresholds: [CUSTOM_150],
        cycleStart,
        forecastKwh: 300,
        cycleDays: 30,
        currentDayOfCycle,
        claim,
        send: async (payload) => {
          sent.push(payload.title);
        },
      });

    expect(await check(14)).toEqual([]);
    expect(sent).toHaveLength(0);
    expect(await check(15)).toEqual([CUSTOM_150.id]);
    expect(sent).toHaveLength(1);
  });

  it("fires again in the next billing cycle", async () => {
    const claim = createClaimStore();
    const sent: string[] = [];
    const send = async (payload: ThresholdAlertPayload) => {
      sent.push(payload.title);
    };

    const cycleOne = new Date("2026-11-01T00:00:00.000Z");
    const cycleTwo = new Date("2026-12-01T00:00:00.000Z");

    await processEligibleThresholds({
      thresholds: [CUSTOM_150],
      cycleStart: cycleOne,
      forecastKwh: 300,
      cycleDays: 30,
      currentDayOfCycle: 15,
      claim,
      send,
    });
    expect(sent).toHaveLength(1);

    await processEligibleThresholds({
      thresholds: [CUSTOM_150],
      cycleStart: cycleTwo,
      forecastKwh: 300,
      cycleDays: 30,
      currentDayOfCycle: 15,
      claim,
      send,
    });
    expect(sent).toHaveLength(2);
  });

  it("fires again after a manual cycle start, then stays silent for that cycle", async () => {
    const claim = createClaimStore();
    const sent: string[] = [];
    const send = async (payload: ThresholdAlertPayload) => {
      sent.push(payload.title);
    };

    const now = new Date("2026-12-18T06:00:00.000Z");
    const automaticCycle = resolveBillingCycle(now, {
      cycleStartDay: 1,
      cycleStartDate: null,
    });
    const manualCycle = resolveBillingCycle(now, {
      cycleStartDay: 1,
      // 5 Dec 2026 00:00 PKT.
      cycleStartDate: new Date("2026-12-04T19:00:00.000Z"),
    });

    const check = (cycleStart: Date) =>
      processEligibleThresholds({
        thresholds: [CUSTOM_150],
        cycleStart,
        forecastKwh: 300,
        cycleDays: 31,
        currentDayOfCycle: 20,
        claim,
        send,
      });

    expect(await check(automaticCycle.start)).toEqual([CUSTOM_150.id]);
    expect(sent).toHaveLength(1);

    expect(await check(manualCycle.start)).toEqual([CUSTOM_150.id]);
    expect(sent).toHaveLength(2);

    expect(await check(manualCycle.start)).toEqual([]);
    expect(sent).toHaveLength(2);
  });

  it("claims atomically so concurrent checks send only one alert", async () => {
    const claim = createClaimStore();
    let sends = 0;
    const send = async () => {
      sends += 1;
    };
    const args = {
      thresholds: [CUSTOM_150],
      cycleStart: new Date("2026-11-01T00:00:00.000Z"),
      forecastKwh: 300,
      cycleDays: 30,
      currentDayOfCycle: 15,
      claim,
      send,
    };

    const results = await Promise.all([
      processEligibleThresholds(args),
      processEligibleThresholds(args),
    ]);

    expect(results.flat()).toEqual([CUSTOM_150.id]);
    expect(sends).toBe(1);
  });

  it("keeps checking other thresholds if one send fails", async () => {
    const claim = createClaimStore();
    const sent: string[] = [];

    const notified = await processEligibleThresholds({
      thresholds: [CUSTOM_150, CUSTOM_170],
      cycleStart: new Date("2026-11-01T00:00:00.000Z"),
      forecastKwh: 300,
      cycleDays: 30,
      currentDayOfCycle: 20,
      claim,
      send: async (payload) => {
        if (payload.title.includes(CUSTOM_150.label)) {
          throw new Error("push service unavailable");
        }
        sent.push(payload.title);
      },
    });

    expect(notified).toEqual([CUSTOM_150.id, CUSTOM_170.id]);
    expect(sent).toHaveLength(1);
    expect(sent[0]).toContain(CUSTOM_170.label);
  });

  it("does not claim or send when the daily rate is zero", async () => {
    let claimed = 0;
    let sent = 0;

    const result = await processEligibleThresholds({
      thresholds: [CUSTOM_150, FIXED],
      cycleStart: new Date("2026-11-01T00:00:00.000Z"),
      forecastKwh: 0,
      cycleDays: 30,
      currentDayOfCycle: 30,
      claim: async () => {
        claimed += 1;
        return true;
      },
      send: async () => {
        sent += 1;
      },
    });

    expect(result).toEqual([]);
    expect(claimed).toBe(0);
    expect(sent).toBe(0);
  });

  it("does not claim or send before any predicted day arrives", async () => {
    let claimed = 0;
    let sent = 0;

    const result = await processEligibleThresholds({
      thresholds: [CUSTOM_150, CUSTOM_170, FIXED],
      cycleStart: new Date("2026-11-01T00:00:00.000Z"),
      forecastKwh: 300,
      cycleDays: 30,
      currentDayOfCycle: 10,
      claim: async () => {
        claimed += 1;
        return true;
      },
      send: async () => {
        sent += 1;
      },
    });

    expect(result).toEqual([]);
    expect(claimed).toBe(0);
    expect(sent).toBe(0);
  });
});

describe("thresholdAlertPayload", () => {
  it("uses plain factual copy without exclamation marks", () => {
    const payload = thresholdAlertPayload(
      FIXED,
      224.53,
      new Date("2026-11-01T00:00:00.000Z"),
    );

    expect(payload.title).toBe("Forecast above Non-protected tariff cliff");
    expect(payload.body).toBe(
      "Projected use this cycle is 224.53 kWh, above the 200 kWh limit.",
    );
    expect(payload.title).not.toContain("!");
    expect(payload.body).not.toContain("!");
    expect(payload.url).toBe("/dashboard");
  });

  it("mentions the custom threshold's own limit", () => {
    const payload = thresholdAlertPayload(
      CUSTOM_170,
      231,
      new Date("2026-11-01T00:00:00.000Z"),
    );

    expect(payload.body).toBe(
      "Projected use this cycle is 231.00 kWh, above the 170 kWh limit.",
    );
  });
});
