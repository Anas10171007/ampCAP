import { randomUUID } from "node:crypto";
import { DEFAULT_CYCLE_START_DAY } from "./cycle";
import { prisma } from "./prisma";

/** Shared fixed-threshold definition used by seeding and per-visitor setup. */
export const FIXED_THRESHOLD = {
  label: "Non-protected tariff cliff",
  unitValue: 200,
  isFixed: true,
} as const;

/** Deterministic per-household id so each household can have only one fixed row. */
export function fixedThresholdId(householdId: string): string {
  return `fixed-${householdId}`;
}

const fixedThresholdFields = {
  label: FIXED_THRESHOLD.label,
  unitValue: FIXED_THRESHOLD.unitValue,
  isFixed: FIXED_THRESHOLD.isFixed,
} as const;

function fixedThresholdCreateData(householdId: string) {
  return {
    id: fixedThresholdId(householdId),
    householdId,
    ...fixedThresholdFields,
  };
}

export async function ensureFixedThreshold(householdId: string) {
  return prisma.threshold.upsert({
    where: { id: fixedThresholdId(householdId) },
    update: {},
    create: fixedThresholdCreateData(householdId),
  });
}

/** Creates a visitor household together with its fixed 200-unit threshold. */
export async function createHouseholdWithFixedThreshold() {
  const householdId = randomUUID();

  return prisma.household.create({
    data: {
      id: householdId,
      cycleStartDay: DEFAULT_CYCLE_START_DAY,
      thresholds: {
        create: {
          id: fixedThresholdId(householdId),
          ...fixedThresholdFields,
        },
      },
    },
  });
}
