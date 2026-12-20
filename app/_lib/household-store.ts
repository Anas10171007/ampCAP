import { randomUUID } from "node:crypto";
import { DEFAULT_CYCLE_START_DAY } from "./cycle";
import { isHouseholdId } from "./household-cookie";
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

function newHouseholdCreateData(householdId: string) {
  return {
    id: householdId,
    cycleStartDay: DEFAULT_CYCLE_START_DAY,
    thresholds: {
      create: {
        id: fixedThresholdId(householdId),
        ...fixedThresholdFields,
      },
    },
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
    data: newHouseholdCreateData(householdId),
  });
}

type NewAuthUser = {
  name?: string | null;
  email: string;
  emailVerified?: Date | null;
  image?: string | null;
};

/**
 * Creates the Auth.js user and gives it exactly one household. If the browser
 * has an anonymous household cookie for an unowned household, that household
 * is attached to the new user. Otherwise a fresh household is created.
 */
export async function createHouseholdUser({
  user,
  householdCookie,
}: {
  user: NewAuthUser;
  householdCookie?: string;
}) {
  return prisma.$transaction(async (tx) => {
    let householdId: string | null = null;

    if (isHouseholdId(householdCookie)) {
      const existing = await tx.household.findUnique({
        where: { id: householdCookie },
        select: { id: true, user: { select: { id: true } } },
      });
      if (existing && existing.user === null) {
        householdId = existing.id;
      }
    }

    if (householdId === null) {
      householdId = randomUUID();
      await tx.household.create({
        data: newHouseholdCreateData(householdId),
      });
    }

    return tx.user.create({
      data: {
        name: user.name ?? null,
        email: user.email,
        emailVerified: user.emailVerified ?? null,
        image: user.image ?? null,
        householdId,
      },
      select: {
        id: true,
        name: true,
        email: true,
        emailVerified: true,
        image: true,
      },
    });
  });
}
