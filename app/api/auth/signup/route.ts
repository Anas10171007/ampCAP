import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import {
  createSession,
  deleteExpiredSessions,
  getSessionUser,
  hashPassword,
} from "@/app/_lib/auth";
import { parseSignupInput } from "@/app/_lib/auth-validation";
import { DEFAULT_CYCLE_START_DAY } from "@/app/_lib/cycle";
import { HOUSEHOLD_COOKIE, householdCookieOptions } from "@/app/_lib/household";
import {
  FIXED_THRESHOLD,
  fixedThresholdId,
} from "@/app/_lib/household-store";
import { prisma } from "@/app/_lib/prisma";
import { readJsonObject } from "@/app/_lib/validation";

const EMAIL_TAKEN_ERROR = "An account with this email already exists.";
const BROWSER_LINKED_ERROR = "This browser is already linked to an account.";

function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === "P2002"
  );
}

export async function POST(request: Request) {
  if (await getSessionUser()) {
    return Response.json(
      { error: "You are already signed in." },
      { status: 409 },
    );
  }

  const body = await readJsonObject(request);
  if (!body.ok) {
    return Response.json({ error: body.error }, { status: 400 });
  }

  const parsed = parseSignupInput(body.value);
  if (!parsed.ok) {
    return Response.json({ error: parsed.error }, { status: 400 });
  }

  const { email, password } = parsed.value;

  const existingEmail = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });
  if (existingEmail) {
    return Response.json({ error: EMAIL_TAKEN_ERROR }, { status: 409 });
  }

  const cookieStore = await cookies();
  const householdCookie = cookieStore.get(HOUSEHOLD_COOKIE)?.value;
  let householdId: string | null = null;

  if (householdCookie) {
    const existingHousehold = await prisma.household.findUnique({
      where: { id: householdCookie },
      select: { id: true, user: { select: { id: true } } },
    });
    if (existingHousehold) {
      if (existingHousehold.user) {
        return Response.json({ error: BROWSER_LINKED_ERROR }, { status: 409 });
      }
      householdId = existingHousehold.id;
    }
  }

  const passwordHash = await hashPassword(password);

  try {
    let user: { id: string; email: string; householdId: string };

    if (householdId) {
      user = await prisma.user.create({
        data: { email, passwordHash, householdId },
        select: { id: true, email: true, householdId: true },
      });
    } else {
      const freshHouseholdId = randomUUID();
      householdId = freshHouseholdId;
      user = await prisma.user.create({
        data: {
          email,
          passwordHash,
          household: {
            create: {
              id: freshHouseholdId,
              cycleStartDay: DEFAULT_CYCLE_START_DAY,
              thresholds: {
                create: {
                  id: fixedThresholdId(freshHouseholdId),
                  ...FIXED_THRESHOLD,
                },
              },
            },
          },
        },
        select: { id: true, email: true, householdId: true },
      });
    }

    await createSession(user.id);
    cookieStore.set(HOUSEHOLD_COOKIE, "", {
      ...householdCookieOptions,
      maxAge: 0,
    });
    await deleteExpiredSessions().catch(() => undefined);

    return Response.json(
      { user: { email: user.email }, householdId: user.householdId },
      { status: 201 },
    );
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      const emailInUse = await prisma.user.findUnique({
        where: { email },
        select: { id: true },
      });
      return Response.json(
        { error: emailInUse ? EMAIL_TAKEN_ERROR : BROWSER_LINKED_ERROR },
        { status: 409 },
      );
    }
    throw error;
  }
}
