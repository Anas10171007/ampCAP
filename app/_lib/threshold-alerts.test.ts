import { describe, expect, it } from "vitest";
import {
  crossedThresholds,
  processThresholdCrossings,
  thresholdAlertPayload,
  type AlertThreshold,
  type ThresholdAlertPayload,
} from "./threshold-alerts";

const FIXED: AlertThreshold = {
  id: "fixed-non-protected-200",
  label: "Non-protected tariff cliff",
  unitValue: 200,
};

const CUSTOM_220: AlertThreshold = {
  id: "custom-220",
  label: "Monthly target",
  unitValue: 220,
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

describe("crossedThresholds", () => {
  it("returns every threshold the forecast moves from at or below to above", () => {
    const thresholds = [
      FIXED,
      { id: "custom-180", label: "Low target", unitValue: 180 },
      CUSTOM_220,
      { id: "custom-250", label: "High target", unitValue: 250 },
    ];

    const crossed = crossedThresholds(190, 230, thresholds);

    expect(crossed.map((threshold) => threshold.id)).toEqual([
      FIXED.id,
      CUSTOM_220.id,
    ]);
  });

  it("crosses when the forecast starts exactly on the threshold", () => {
    expect(crossedThresholds(200, 200.01, [FIXED])).toEqual([FIXED]);
    expect(crossedThresholds(200, 200, [FIXED])).toEqual([]);
  });

  it("does not fire while the forecast is already above the threshold", () => {
    expect(crossedThresholds(200.01, 260, [FIXED])).toEqual([]);
  });

  it("does not fire when the forecast drops", () => {
    expect(crossedThresholds(230, 190, [FIXED, CUSTOM_220])).toEqual([]);
  });

  it("handles custom thresholds without any fixed threshold present", () => {
    expect(crossedThresholds(180, 221, [CUSTOM_220])).toEqual([CUSTOM_220]);
  });
});

describe("processThresholdCrossings", () => {
  it("fires once at the crossing, stays silent while still over, and fires again next cycle", async () => {
    const claim = createClaimStore();
    const sent: ThresholdAlertPayload[] = [];
    const send = async (payload: ThresholdAlertPayload) => {
      sent.push(payload);
    };

    const cycleOne = new Date("2026-11-01T00:00:00.000Z");
    const cycleTwo = new Date("2026-12-01T00:00:00.000Z");
    const thresholds = [FIXED, CUSTOM_220];

    // 190 -> 210 crosses the fixed 200 threshold only.
    const first = await processThresholdCrossings({
      thresholds,
      cycleStart: cycleOne,
      beforeForecastKwh: 190,
      afterForecastKwh: 210,
      claim,
      send,
    });
    expect(first).toEqual([FIXED.id]);
    expect(sent).toHaveLength(1);

    // 210 -> 215: fixed 200 is still over and custom 220 is still below.
    const stillOver = await processThresholdCrossings({
      thresholds,
      cycleStart: cycleOne,
      beforeForecastKwh: 210,
      afterForecastKwh: 215,
      claim,
      send,
    });
    expect(stillOver).toEqual([]);
    expect(sent).toHaveLength(1);

    // 215 -> 230 crosses the custom 220 threshold once.
    const customCrossing = await processThresholdCrossings({
      thresholds,
      cycleStart: cycleOne,
      beforeForecastKwh: 215,
      afterForecastKwh: 230,
      claim,
      send,
    });
    expect(customCrossing).toEqual([CUSTOM_220.id]);
    expect(sent).toHaveLength(2);

    // A replayed crossing in the same cycle is blocked by the claim.
    const replay = await processThresholdCrossings({
      thresholds,
      cycleStart: cycleOne,
      beforeForecastKwh: 190,
      afterForecastKwh: 230,
      claim,
      send,
    });
    expect(replay).toEqual([]);
    expect(sent).toHaveLength(2);

    // Next billing cycle: the forecast starts below and crosses again.
    const nextCycle = await processThresholdCrossings({
      thresholds,
      cycleStart: cycleTwo,
      beforeForecastKwh: 190,
      afterForecastKwh: 230,
      claim,
      send,
    });
    expect(nextCycle).toEqual([FIXED.id, CUSTOM_220.id]);
    expect(sent).toHaveLength(4);
  });

  it("claims atomically so concurrent checks send only one alert", async () => {
    const claim = createClaimStore();
    let sends = 0;
    const send = async () => {
      sends += 1;
    };

    const results = await Promise.all([
      processThresholdCrossings({
        thresholds: [FIXED],
        cycleStart: new Date("2026-11-01T00:00:00.000Z"),
        beforeForecastKwh: 199,
        afterForecastKwh: 201,
        claim,
        send,
      }),
      processThresholdCrossings({
        thresholds: [FIXED],
        cycleStart: new Date("2026-11-01T00:00:00.000Z"),
        beforeForecastKwh: 199,
        afterForecastKwh: 201,
        claim,
        send,
      }),
    ]);

    expect(results.flat()).toEqual([FIXED.id]);
    expect(sends).toBe(1);
  });

  it("keeps checking other thresholds if one send fails", async () => {
    const claim = createClaimStore();
    const sent: string[] = [];

    const notified = await processThresholdCrossings({
      thresholds: [FIXED, CUSTOM_220],
      cycleStart: new Date("2026-11-01T00:00:00.000Z"),
      beforeForecastKwh: 190,
      afterForecastKwh: 230,
      claim,
      send: async (payload) => {
        if (payload.title.includes(FIXED.label)) {
          throw new Error("push service unavailable");
        }
        sent.push(payload.title);
      },
    });

    expect(notified).toEqual([FIXED.id, CUSTOM_220.id]);
    expect(sent).toHaveLength(1);
    expect(sent[0]).toContain(CUSTOM_220.label);
  });

  it("does not claim or send when no threshold crosses", async () => {
    let claimed = 0;
    let sent = 0;

    const result = await processThresholdCrossings({
      thresholds: [FIXED, CUSTOM_220],
      cycleStart: new Date("2026-11-01T00:00:00.000Z"),
      beforeForecastKwh: 150,
      afterForecastKwh: 190,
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
    expect(payload.url).toBe("/");
  });

  it("mentions the custom threshold's own limit", () => {
    const payload = thresholdAlertPayload(
      CUSTOM_220,
      231,
      new Date("2026-11-01T00:00:00.000Z"),
    );

    expect(payload.body).toBe(
      "Projected use this cycle is 231.00 kWh, above the 220 kWh limit.",
    );
  });
});
