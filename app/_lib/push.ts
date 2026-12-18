import { sendNotification, setVapidDetails } from "web-push";
import { prisma } from "./prisma";
import type { ThresholdAlertPayload } from "./threshold-alerts";

function configureVapid(): void {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT;
  if (!publicKey || !privateKey || !subject) {
    throw new Error("Web Push VAPID environment variables are not configured.");
  }
  setVapidDetails(subject, publicKey, privateKey);
}

/**
 * Sends one Web Push payload to every stored subscription for the household.
 * Subscriptions the push service reports as gone (404/410) are removed.
 * Delivery failures are counted and reported, never thrown to the caller.
 */
export async function sendPushToHousehold(
  householdId: string,
  payload: ThresholdAlertPayload,
): Promise<{ sent: number; removed: number; failed: number }> {
  const subscriptions = await prisma.pushSubscription.findMany({
    where: { householdId },
    select: { id: true, endpoint: true, p256dh: true, auth: true },
  });
  if (subscriptions.length === 0) {
    return { sent: 0, removed: 0, failed: 0 };
  }

  try {
    configureVapid();
  } catch (error) {
    console.error(
      error instanceof Error ? error.message : "Web Push configuration failed.",
    );
    return { sent: 0, removed: 0, failed: subscriptions.length };
  }

  let sent = 0;
  let removed = 0;
  let failed = 0;
  const body = JSON.stringify(payload);

  await Promise.all(
    subscriptions.map(async (subscription) => {
      try {
        await sendNotification(
          {
            endpoint: subscription.endpoint,
            keys: { p256dh: subscription.p256dh, auth: subscription.auth },
          },
          body,
          { TTL: 24 * 60 * 60 },
        );
        sent += 1;
      } catch (error) {
        const statusCode = (error as { statusCode?: number }).statusCode;
        if (statusCode === 404 || statusCode === 410) {
          await prisma.pushSubscription
            .deleteMany({ where: { id: subscription.id } })
            .catch(() => undefined);
          removed += 1;
        } else {
          failed += 1;
          console.error("Push delivery failed.", statusCode ?? "network");
        }
      }
    }),
  );

  return { sent, removed, failed };
}
