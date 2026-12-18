import { cookies } from "next/headers";
import { createHouseholdWithFixedThreshold } from "./household-store";
import { prisma } from "./prisma";

export { ensureFixedThreshold } from "./household-store";

export const HOUSEHOLD_COOKIE = "ampcap_household";

const COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365;
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Read-only household lookup for routes that must not create or mutate any
 * household data when the device cookie is missing or stale.
 */
export async function findHouseholdForRequest() {
  const cookieStore = await cookies();
  const value = cookieStore.get(HOUSEHOLD_COOKIE)?.value;

  if (!value || !UUID_PATTERN.test(value)) return null;
  return prisma.household.findUnique({ where: { id: value } });
}

/**
 * Resolves the visitor's household from the HTTP-only device cookie. A missing,
 * stale, or malformed cookie creates a fresh household (with its fixed
 * threshold) and writes the new UUID cookie on the response.
 */
export async function getHouseholdForRequest() {
  const existing = await findHouseholdForRequest();
  if (existing) return existing;

  const household = await createHouseholdWithFixedThreshold();
  const cookieStore = await cookies();
  cookieStore.set(HOUSEHOLD_COOKIE, household.id, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: COOKIE_MAX_AGE_SECONDS,
  });
  return household;
}
