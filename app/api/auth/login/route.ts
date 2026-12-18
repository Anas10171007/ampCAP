import { cookies } from "next/headers";
import {
  createSession,
  deleteExpiredSessions,
  verifyAgainstDummyPassword,
  verifyPassword,
} from "@/app/_lib/auth";
import {
  PASSWORD_MAX_BYTES,
  parseLoginInput,
  passwordByteLength,
} from "@/app/_lib/auth-validation";
import { HOUSEHOLD_COOKIE, householdCookieOptions } from "@/app/_lib/household";
import { prisma } from "@/app/_lib/prisma";
import { readJsonObject } from "@/app/_lib/validation";

const INVALID_CREDENTIALS = "Incorrect email or password.";

export async function POST(request: Request) {
  const body = await readJsonObject(request);
  if (!body.ok) {
    return Response.json({ error: body.error }, { status: 400 });
  }

  const parsed = parseLoginInput(body.value);
  if (!parsed.ok) {
    return Response.json({ error: parsed.error }, { status: 400 });
  }

  const { email, password } = parsed.value;

  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, email: true, passwordHash: true, householdId: true },
  });

  if (!user) {
    await verifyAgainstDummyPassword(password);
    return Response.json({ error: INVALID_CREDENTIALS }, { status: 401 });
  }

  let valid = false;
  if (passwordByteLength(password) <= PASSWORD_MAX_BYTES) {
    valid = await verifyPassword(password, user.passwordHash);
  } else {
    // No stored password exceeds the bcrypt input limit, so this cannot match.
    await verifyAgainstDummyPassword(password);
  }

  if (!valid) {
    return Response.json({ error: INVALID_CREDENTIALS }, { status: 401 });
  }

  await createSession(user.id);

  const cookieStore = await cookies();
  cookieStore.set(HOUSEHOLD_COOKIE, "", {
    ...householdCookieOptions,
    maxAge: 0,
  });
  await deleteExpiredSessions().catch(() => undefined);

  return Response.json({
    user: { email: user.email },
    householdId: user.householdId,
  });
}
