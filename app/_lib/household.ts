import { cookies } from "next/headers";
import { auth } from "@/auth";
import { createHouseholdWithFixedThreshold } from "./household-store";
import {
  HOUSEHOLD_COOKIE,
  householdCookieOptions,
  isHouseholdId,
} from "./household-cookie";
import { prisma } from "./prisma";

export {
  HOUSEHOLD_COOKIE,
  householdCookieOptions,
} from "./household-cookie";
export { ensureFixedThreshold } from "./household-store";

const householdSelect = {
  id: true,
  cycleStartDay: true,
  cycleStartDate: true,
  meterId: true,
  meterOwnerName: true,
  createdAt: true,
} as const;

/**
 * Household owned by the active Auth.js session, or null when the request is
 * anonymous. Read-only: never creates users, households, or cookies.
 */
async function findAccountHousehold() {
  const session = await auth();
  if (!session?.user?.id) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { household: { select: householdSelect } },
  });
  return user?.household ?? null;
}

/**
 * Read-only household lookup for routes that must not create or mutate any
 * household data when the device cookie is missing or stale. A signed-in
 * session takes precedence; otherwise an unowned device-cookie household is
 * returned. Account-owned households are never reachable from a bare cookie.
 */
export async function findHouseholdForRequest() {
  const accountHousehold = await findAccountHousehold();
  if (accountHousehold) return accountHousehold;

  const cookieStore = await cookies();
  const value = cookieStore.get(HOUSEHOLD_COOKIE)?.value;
  if (!isHouseholdId(value)) return null;

  const existing = await prisma.household.findUnique({
    where: { id: value },
    select: { ...householdSelect, user: { select: { id: true } } },
  });
  if (!existing || existing.user !== null) return null;

  return {
    id: existing.id,
    cycleStartDay: existing.cycleStartDay,
    cycleStartDate: existing.cycleStartDate,
    meterId: existing.meterId,
    meterOwnerName: existing.meterOwnerName,
    createdAt: existing.createdAt,
  };
}

/**
 * Anonymous fallback: resolves the visitor's household from the HTTP-only
 * device cookie. A missing, stale, or malformed cookie creates a fresh
 * household (with its fixed threshold) and writes the new UUID cookie on the
 * response.
 */
async function getAnonymousHousehold() {
  const cookieStore = await cookies();
  const value = cookieStore.get(HOUSEHOLD_COOKIE)?.value;

  if (isHouseholdId(value)) {
    const existing = await prisma.household.findUnique({
      where: { id: value },
      select: { ...householdSelect, user: { select: { id: true } } },
    });
    // Households linked to an account are reachable only through a session.
    if (existing && existing.user === null) {
      return {
        id: existing.id,
        cycleStartDay: existing.cycleStartDay,
        cycleStartDate: existing.cycleStartDate,
        meterId: existing.meterId,
        meterOwnerName: existing.meterOwnerName,
        createdAt: existing.createdAt,
      };
    }
  }

  const household = await createHouseholdWithFixedThreshold();
  cookieStore.set(HOUSEHOLD_COOKIE, household.id, householdCookieOptions);
  return household;
}

/**
 * Resolves the household for an API request. An authenticated Auth.js session
 * takes precedence; requests with no active session fall back to the anonymous
 * per-browser household cookie.
 */
export async function getHouseholdContextForRequest() {
  const session = await auth();
  if (session?.user?.id) {
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        name: true,
        email: true,
        household: { select: householdSelect },
      },
    });
    if (user) {
      return {
        household: user.household,
        account: { name: user.name, email: user.email },
      };
    }
  }

  const household = await getAnonymousHousehold();
  return { household, account: null };
}

export async function getHouseholdForRequest() {
  const { household } = await getHouseholdContextForRequest();
  return household;
}
