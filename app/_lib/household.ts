import { cookies } from "next/headers";
import { getSessionUser } from "./auth";
import { createHouseholdWithFixedThreshold } from "./household-store";
import { prisma } from "./prisma";

export { ensureFixedThreshold } from "./household-store";

export const HOUSEHOLD_COOKIE = "ampcap_household";

const COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365;
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const householdCookieOptions = {
  httpOnly: true,
  secure: true,
  sameSite: "lax",
  path: "/",
  maxAge: COOKIE_MAX_AGE_SECONDS,
} as const;

/**
 * Anonymous fallback: resolves the visitor's household from the HTTP-only
 * device cookie. A missing, stale, or malformed cookie creates a fresh
 * household (with its fixed threshold) and writes the new UUID cookie on the
 * response.
 */
async function getAnonymousHousehold() {
  const cookieStore = await cookies();
  const value = cookieStore.get(HOUSEHOLD_COOKIE)?.value;

  if (value && UUID_PATTERN.test(value)) {
    const existing = await prisma.household.findUnique({
      where: { id: value },
      select: {
        id: true,
        cycleStartDay: true,
        createdAt: true,
        user: { select: { id: true } },
      },
    });
    // Households linked to an account are reachable only through a session.
    if (existing && existing.user === null) {
      return {
        id: existing.id,
        cycleStartDay: existing.cycleStartDay,
        createdAt: existing.createdAt,
      };
    }
  }

  const household = await createHouseholdWithFixedThreshold();
  cookieStore.set(HOUSEHOLD_COOKIE, household.id, householdCookieOptions);
  return household;
}

/**
 * Resolves the household for an API request. An authenticated session takes
 * precedence; requests with no active session fall back to the anonymous
 * per-browser household cookie.
 */
export async function getHouseholdContextForRequest() {
  const sessionUser = await getSessionUser();
  if (sessionUser) {
    return {
      household: sessionUser.household,
      account: { email: sessionUser.email },
    };
  }

  const household = await getAnonymousHousehold();
  return { household, account: null };
}

export async function getHouseholdForRequest() {
  const { household } = await getHouseholdContextForRequest();
  return household;
}
