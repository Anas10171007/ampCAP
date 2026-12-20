import { describe, expect, it } from "vitest";
import { getBillingCycle } from "./cycle";
import { parseNewCycle } from "./validation";

const NOW = new Date("2026-12-18T06:00:00.000Z");
const ACTIVE_CYCLE = getBillingCycle(NOW, 1);

function validBody(overrides: Record<string, unknown> = {}) {
  return {
    cycleStartDate: "2026-11-30",
    cycleStartReading: 1234.5,
    meterId: "M-1",
    meterOwnerName: "Ali",
    ...overrides,
  };
}

describe("parseNewCycle", () => {
  it("parses a past date outside the active cycle as 00:00 PKT", () => {
    const result = parseNewCycle(validBody(), ACTIVE_CYCLE, NOW);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.value.cycleStartDate.toISOString()).toBe(
      "2026-11-29T19:00:00.000Z",
    );
    expect(result.value.cycleStartReading).toBe(1234.5);
    expect(result.value.meterId).toBe("M-1");
    expect(result.value.meterOwnerName).toBe("Ali");
  });

  it("trims optional meter fields and turns blanks into null", () => {
    const result = parseNewCycle(
      validBody({ meterId: "  ", meterOwnerName: "  Ali  " }),
      ACTIVE_CYCLE,
      NOW,
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.meterId).toBeNull();
    expect(result.value.meterOwnerName).toBe("Ali");

    const missing = parseNewCycle(
      { cycleStartDate: "2026-11-30", cycleStartReading: 0 },
      ACTIVE_CYCLE,
      NOW,
    );
    expect(missing.ok).toBe(true);
    if (!missing.ok) return;
    expect(missing.value.meterId).toBeNull();
    expect(missing.value.meterOwnerName).toBeNull();
  });

  it("requires a valid calendar date", () => {
    for (const cycleStartDate of [
      undefined,
      "",
      "2026-2-5",
      "2026-02-31",
      "not-a-date",
    ]) {
      const result = parseNewCycle(
        validBody({ cycleStartDate }),
        ACTIVE_CYCLE,
        NOW,
      );
      expect(result).toEqual({
        ok: false,
        error: "Enter a valid cycle start date.",
      });
    }
  });

  it("rejects future dates", () => {
    const result = parseNewCycle(
      validBody({ cycleStartDate: "2026-12-25" }),
      ACTIVE_CYCLE,
      NOW,
    );
    expect(result).toEqual({
      ok: false,
      error: "Cycle start date cannot be in the future.",
    });
  });

  it("rejects dates inside the active cycle with its range", () => {
    for (const cycleStartDate of ["2026-12-01", "2026-12-18"]) {
      const result = parseNewCycle(
        validBody({ cycleStartDate }),
        ACTIVE_CYCLE,
        NOW,
      );
      expect(result).toEqual({
        ok: false,
        error:
          "Cycle start date cannot fall within the current cycle (01 Dec — 31 Dec).",
      });
    }
  });

  it("rejects the day before the active cycle start only when it is inside", () => {
    // 30 Nov is the day before the 1 Dec boundary, so it is allowed.
    const allowed = parseNewCycle(
      validBody({ cycleStartDate: "2026-11-30" }),
      ACTIVE_CYCLE,
      NOW,
    );
    expect(allowed.ok).toBe(true);
  });

  it("rejects missing, non-numeric, negative, and over-limit readings", () => {
    const missing = parseNewCycle(
      validBody({ cycleStartReading: undefined }),
      ACTIVE_CYCLE,
      NOW,
    );
    expect(missing).toEqual({
      ok: false,
      error: "Enter a starting meter reading.",
    });

    const nonNumeric = parseNewCycle(
      validBody({ cycleStartReading: "1234" }),
      ACTIVE_CYCLE,
      NOW,
    );
    expect(nonNumeric).toEqual({
      ok: false,
      error: "Enter a starting meter reading.",
    });

    const negative = parseNewCycle(
      validBody({ cycleStartReading: -1 }),
      ACTIVE_CYCLE,
      NOW,
    );
    expect(negative).toEqual({
      ok: false,
      error: "Starting meter reading must be zero or greater.",
    });

    const overLimit = parseNewCycle(
      validBody({ cycleStartReading: 10_000_001 }),
      ACTIVE_CYCLE,
      NOW,
    );
    expect(overLimit).toEqual({
      ok: false,
      error: "Starting meter reading must be at most 10000000.",
    });
  });

  it("rejects meter fields that are too long or not strings", () => {
    const longMeterId = parseNewCycle(
      validBody({ meterId: "x".repeat(61) }),
      ACTIVE_CYCLE,
      NOW,
    );
    expect(longMeterId).toEqual({
      ok: false,
      error: "Meter ID must be at most 60 characters.",
    });

    const longOwner = parseNewCycle(
      validBody({ meterOwnerName: "x".repeat(81) }),
      ACTIVE_CYCLE,
      NOW,
    );
    expect(longOwner).toEqual({
      ok: false,
      error: "Meter owner name must be at most 80 characters.",
    });

    const wrongType = parseNewCycle(
      validBody({ meterId: 42 }),
      ACTIVE_CYCLE,
      NOW,
    );
    expect(wrongType).toEqual({
      ok: false,
      error: "Meter ID must be a string.",
    });
  });
});
