import { prisma } from "./prisma";
import { DEFAULT_CYCLE_START_DAY } from "./cycle";

/** Single-household app: one deterministic row, no auth or tenancy. */
export const HOUSEHOLD_ID = "default";

/** Deterministic id so the 200-unit fixed threshold can only ever exist once. */
export const FIXED_THRESHOLD_ID = "fixed-non-protected-200";
export const FIXED_THRESHOLD = {
  label: "Non-protected tariff cliff",
  unitValue: 200,
} as const;

export async function getHousehold() {
  const existing = await prisma.household.findUnique({
    where: { id: HOUSEHOLD_ID },
  });
  if (existing) return existing;

  return prisma.household.upsert({
    where: { id: HOUSEHOLD_ID },
    update: {},
    create: {
      id: HOUSEHOLD_ID,
      cycleStartDay: DEFAULT_CYCLE_START_DAY,
    },
  });
}

export async function ensureFixedThreshold(householdId: string) {
  const existing = await prisma.threshold.findUnique({
    where: { id: FIXED_THRESHOLD_ID },
  });
  if (existing) return existing;

  return prisma.threshold.upsert({
    where: { id: FIXED_THRESHOLD_ID },
    update: {},
    create: {
      id: FIXED_THRESHOLD_ID,
      householdId,
      label: FIXED_THRESHOLD.label,
      unitValue: FIXED_THRESHOLD.unitValue,
      isFixed: true,
    },
  });
}
