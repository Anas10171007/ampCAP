import { getHouseholdForRequest } from "@/app/_lib/household";
import { prisma } from "@/app/_lib/prisma";
import {
  parsePushSubscription,
  parsePushSubscriptionDelete,
  readJsonObject,
} from "@/app/_lib/validation";

export async function POST(request: Request) {
  const household = await getHouseholdForRequest();

  const body = await readJsonObject(request);
  if (!body.ok) {
    return Response.json({ error: body.error }, { status: 400 });
  }

  const parsed = parsePushSubscription(body.value);
  if (!parsed.ok) {
    return Response.json({ error: parsed.error }, { status: 400 });
  }

  const subscription = await prisma.pushSubscription.upsert({
    where: { endpoint: parsed.value.endpoint },
    update: {
      householdId: household.id,
      p256dh: parsed.value.keys.p256dh,
      auth: parsed.value.keys.auth,
    },
    create: {
      householdId: household.id,
      endpoint: parsed.value.endpoint,
      p256dh: parsed.value.keys.p256dh,
      auth: parsed.value.keys.auth,
    },
    select: { id: true, endpoint: true, createdAt: true },
  });

  return Response.json({ subscription }, { status: 201 });
}

export async function DELETE(request: Request) {
  const household = await getHouseholdForRequest();

  const body = await readJsonObject(request);
  if (!body.ok) {
    return Response.json({ error: body.error }, { status: 400 });
  }

  const parsed = parsePushSubscriptionDelete(body.value);
  if (!parsed.ok) {
    return Response.json({ error: parsed.error }, { status: 400 });
  }

  await prisma.pushSubscription.deleteMany({
    where: { householdId: household.id, endpoint: parsed.value.endpoint },
  });

  return Response.json({ ok: true });
}
