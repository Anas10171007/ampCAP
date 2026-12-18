export const HOUSEHOLD_COOKIE = "ampcap_household";

const COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365;
const HOUSEHOLD_ID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const householdCookieOptions = {
  httpOnly: true,
  secure: true,
  sameSite: "lax",
  path: "/",
  maxAge: COOKIE_MAX_AGE_SECONDS,
} as const;

export function isHouseholdId(value: string | undefined): value is string {
  return value !== undefined && HOUSEHOLD_ID_PATTERN.test(value);
}
