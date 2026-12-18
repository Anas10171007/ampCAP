import { describe, expect, it } from "vitest";
import { APPLIANCE_LIBRARY } from "./appliance-library";

describe("APPLIANCE_LIBRARY", () => {
  it("contains the 23 locked quick-add appliances with unique ids", () => {
    expect(APPLIANCE_LIBRARY).toHaveLength(23);
    expect(new Set(APPLIANCE_LIBRARY.map((item) => item.id)).size).toBe(23);
  });

  it("keeps the locked figures verbatim", () => {
    const byName = new Map(APPLIANCE_LIBRARY.map((item) => [item.name, item]));

    expect(byName.get("Ceiling fan")).toMatchObject({ wattage: 80, hoursPerDay: 10 });
    expect(byName.get("Split AC 1.5-ton")).toMatchObject({ wattage: 1800, hoursPerDay: 6 });
    expect(byName.get("Inverter AC 1-ton (steady-state)")).toMatchObject({
      wattage: 700,
      hoursPerDay: 6,
    });
    expect(byName.get("Refrigerator")).toMatchObject({ wattage: 180, hoursPerDay: 24 });
    expect(byName.get("Electric kettle")).toMatchObject({ wattage: 1500, hoursPerDay: 0.2 });
    expect(byName.get('LED TV 32-42"')).toMatchObject({ wattage: 110, hoursPerDay: 5 });
    expect(byName.get("Mobile charger")).toMatchObject({ wattage: 10, hoursPerDay: 2 });
  });
});
