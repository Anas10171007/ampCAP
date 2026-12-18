import { cookies } from "next/headers";
import { deleteSession } from "@/app/_lib/auth";
import { HOUSEHOLD_COOKIE, householdCookieOptions } from "@/app/_lib/household";

export async function POST() {
  await deleteSession();

  const cookieStore = await cookies();
  cookieStore.set(HOUSEHOLD_COOKIE, "", {
    ...householdCookieOptions,
    maxAge: 0,
  });

  return Response.json({ ok: true });
}
