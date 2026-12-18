import { describe, expect, it } from "vitest";
import { confidenceLevel } from "./confidence";

describe("confidenceLevel", () => {
  it("is poor with 0 readings this cycle", () => {
    expect(confidenceLevel(0)).toBe("poor");
  });

  it("is poor with 1 reading this cycle", () => {
    expect(confidenceLevel(1)).toBe("poor");
  });

  it("crosses to good exactly at 2 readings", () => {
    expect(confidenceLevel(1)).toBe("poor");
    expect(confidenceLevel(2)).toBe("good");
  });

  it("stays good with more than 2 readings", () => {
    expect(confidenceLevel(3)).toBe("good");
    expect(confidenceLevel(12)).toBe("good");
  });

  it("rejects negative or fractional counts", () => {
    expect(() => confidenceLevel(-1)).toThrow(RangeError);
    expect(() => confidenceLevel(1.5)).toThrow(RangeError);
  });
});
