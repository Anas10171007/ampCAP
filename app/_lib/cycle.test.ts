import { describe, expect, it } from "vitest";
import { getBillingCycle, getDayOfCycle } from "./cycle";

describe("getBillingCycle — default start day 1 (calendar months in PKT)", () => {
  it("maps mid-December 2026 to 1 Dec 00:00 PKT – 1 Jan 00:00 PKT", () => {
    const cycle = getBillingCycle(new Date("2026-12-18T06:00:00.000Z"), 1);
    expect(cycle.start.toISOString()).toBe("2026-11-30T19:00:00.000Z");
    expect(cycle.end.toISOString()).toBe("2026-12-31T19:00:00.000Z");
    expect(cycle.days).toBe(31);
  });

  it("uses the PKT calendar month, not the UTC one, right after midnight PKT", () => {
    // 31 Dec 2026 20:00 UTC is already 1 Jan 2027 01:00 in Pakistan.
    const cycle = getBillingCycle(new Date("2026-12-31T20:00:00.000Z"), 1);
    expect(cycle.start.toISOString()).toBe("2026-12-31T19:00:00.000Z");
    expect(cycle.end.toISOString()).toBe("2027-01-31T19:00:00.000Z");
    expect(cycle.days).toBe(31);
  });

  it("uses the PKT calendar month, not the UTC one, at 19:00–24:00 UTC on the last day", () => {
    // 31 Dec 2026 19:30 UTC is 1 Jan 2027 00:30 PKT.
    const cycle = getBillingCycle(new Date("2026-12-31T19:30:00.000Z"), 1);
    expect(cycle.start.toISOString()).toBe("2026-12-31T19:00:00.000Z");
    expect(cycle.end.toISOString()).toBe("2027-01-31T19:00:00.000Z");
    expect(cycle.days).toBe(31);
  });

  it("returns 28 days for a non-leap February", () => {
    const cycle = getBillingCycle(new Date("2027-02-15T12:00:00.000Z"), 1);
    expect(cycle.start.toISOString()).toBe("2027-01-31T19:00:00.000Z");
    expect(cycle.end.toISOString()).toBe("2027-02-28T19:00:00.000Z");
    expect(cycle.days).toBe(28);
  });

  it("returns 29 days for a leap February", () => {
    const cycle = getBillingCycle(new Date("2028-02-15T12:00:00.000Z"), 1);
    expect(cycle.start.toISOString()).toBe("2028-01-31T19:00:00.000Z");
    expect(cycle.end.toISOString()).toBe("2028-02-29T19:00:00.000Z");
    expect(cycle.days).toBe(29);
  });
});

describe("getDayOfCycle", () => {
  const cycle = getBillingCycle(new Date("2026-12-18T06:00:00.000Z"), 1);

  it("starts at day 1 on the cycle's first day", () => {
    expect(getDayOfCycle(new Date(cycle.start), cycle)).toBe(1);
  });

  it("counts whole PKT days into the cycle", () => {
    // 14 Dec 2026 00:00 PKT is 13 Dec 19:00 UTC.
    expect(getDayOfCycle(new Date("2026-12-13T19:00:00.000Z"), cycle)).toBe(14);
    expect(getDayOfCycle(new Date("2026-12-18T06:00:00.000Z"), cycle)).toBe(18);
  });

  it("returns the last day during the final day of the cycle", () => {
    expect(getDayOfCycle(new Date("2026-12-31T18:59:59.999Z"), cycle)).toBe(31);
  });

  it("clamps values outside the cycle", () => {
    expect(getDayOfCycle(new Date("2026-11-30T18:59:59.999Z"), cycle)).toBe(1);
    expect(getDayOfCycle(new Date(cycle.end), cycle)).toBe(cycle.days);
  });

  it("uses the same day count for a custom cycle start day", () => {
    const customCycle = getBillingCycle(
      new Date("2026-12-18T06:00:00.000Z"),
      10,
    );
    expect(getDayOfCycle(new Date(customCycle.start), customCycle)).toBe(1);
    expect(getDayOfCycle(new Date("2026-12-23T06:00:00.000Z"), customCycle)).toBe(
      14,
    );
  });
});

describe("getBillingCycle — custom start day 10", () => {
  it("runs 10 Dec 00:00 PKT – 10 Jan 00:00 PKT on 18 Dec", () => {
    const cycle = getBillingCycle(new Date("2026-12-18T06:00:00.000Z"), 10);
    expect(cycle.start.toISOString()).toBe("2026-12-09T19:00:00.000Z");
    expect(cycle.end.toISOString()).toBe("2027-01-09T19:00:00.000Z");
    expect(cycle.days).toBe(31);
  });

  it("uses the previous month's start when today is before the start day", () => {
    const cycle = getBillingCycle(new Date("2026-12-05T06:00:00.000Z"), 10);
    expect(cycle.start.toISOString()).toBe("2026-11-09T19:00:00.000Z");
    expect(cycle.end.toISOString()).toBe("2026-12-09T19:00:00.000Z");
    expect(cycle.days).toBe(30);
  });

  it("starts the new cycle exactly at the boundary instant", () => {
    // 10 Dec 2026 00:00 PKT is 9 Dec 2026 19:00 UTC.
    const cycle = getBillingCycle(new Date("2026-12-09T19:00:00.000Z"), 10);
    expect(cycle.start.toISOString()).toBe("2026-12-09T19:00:00.000Z");
    expect(cycle.end.toISOString()).toBe("2027-01-09T19:00:00.000Z");
  });

  it("keeps the previous cycle one millisecond before the boundary", () => {
    const cycle = getBillingCycle(new Date("2026-12-09T18:59:59.999Z"), 10);
    expect(cycle.start.toISOString()).toBe("2026-11-09T19:00:00.000Z");
    expect(cycle.end.toISOString()).toBe("2026-12-09T19:00:00.000Z");
  });
});
