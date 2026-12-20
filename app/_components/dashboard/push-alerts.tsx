"use client";

import { useEffect, useState } from "react";
import { apiRequest } from "@/app/_lib/api-client";
import { focusRingClass } from "./controls";

type AlertState = "checking" | "unsupported" | "denied" | "idle" | "enabled";
type PendingAction = "enable" | "disable" | null;

const VAPID_PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";

const alertButtonClass = `mt-1.5 inline-flex items-center justify-center border border-amp-line bg-transparent px-3 py-1.5 font-body text-[10px] font-semibold uppercase tracking-[0.18em] text-amp-white transition-colors hover:border-amp-current-bright disabled:cursor-not-allowed disabled:opacity-40 ${focusRingClass}`;

function urlBase64ToUint8Array(value: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (value.length % 4)) % 4);
  const base64 = (value + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = window.atob(base64);
  const bytes = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i += 1) {
    bytes[i] = raw.charCodeAt(i);
  }
  return bytes;
}

export function PushAlerts({ householdId }: { householdId?: string }) {
  const [state, setState] = useState<AlertState>("checking");
  const [pendingAction, setPendingAction] = useState<PendingAction>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    // Wait until the dashboard has resolved the request's household so a
    // sync cannot race household creation and bind to a stale household.
    if (!householdId) return;
    let active = true;

    async function checkExisting() {
      if (
        !("serviceWorker" in navigator) ||
        !("PushManager" in window) ||
        !("Notification" in window)
      ) {
        if (active) setState("unsupported");
        return;
      }

      try {
        const registration = await navigator.serviceWorker.ready;
        const existing = await registration.pushManager.getSubscription();
        if (!active) return;
        if (existing) {
          const json = existing.toJSON();
          if (!json.endpoint || !json.keys?.p256dh || !json.keys?.auth) {
            throw new Error("Browser returned an incomplete push subscription.");
          }
          // Re-bind the browser's subscription to the household resolved for
          // this session/cookie so sign-in, sign-out, and account switches
          // cannot leave alerts attached to a previous household.
          await apiRequest<{ subscription: { id: string } }>(
            "/api/push/subscribe",
            {
              method: "POST",
              body: JSON.stringify({
                endpoint: json.endpoint,
                keys: { p256dh: json.keys.p256dh, auth: json.keys.auth },
              }),
            },
          );
          if (active) setState("enabled");
          return;
        }
      } catch (syncError) {
        if (!active) return;
        setState("idle");
        setMessage(
          syncError instanceof Error
            ? syncError.message
            : "Could not check push alerts.",
        );
        return;
      }

      if (Notification.permission === "denied") {
        if (active) setState("denied");
        return;
      }

      if (active) setState("idle");
    }

    void checkExisting();
    return () => {
      active = false;
    };
  }, [householdId]);

  async function enableAlerts() {
    if (
      !("serviceWorker" in navigator) ||
      !("PushManager" in window) ||
      !("Notification" in window)
    ) {
      setState("unsupported");
      return;
    }
    if (!VAPID_PUBLIC_KEY) {
      setMessage("Alerts are not configured.");
      return;
    }

    setPendingAction("enable");
    setMessage(null);

    try {
      const permission = await Notification.requestPermission();
      if (permission === "denied") {
        setState("denied");
        return;
      }
      if (permission !== "granted") {
        setState("idle");
        return;
      }

      const registration = await navigator.serviceWorker.ready;
      let subscription = await registration.pushManager.getSubscription();
      if (!subscription) {
        subscription = await Promise.race([
          registration.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
          }),
          new Promise<never>((_, reject) => {
            window.setTimeout(
              () => reject(new Error("Push subscription timed out.")),
              20_000,
            );
          }),
        ]);
      }

      const json = subscription.toJSON();
      if (!json.endpoint || !json.keys?.p256dh || !json.keys?.auth) {
        throw new Error("Browser did not return a complete subscription.");
      }

      await apiRequest<{ subscription: { id: string } }>("/api/push/subscribe", {
        method: "POST",
        body: JSON.stringify({
          endpoint: json.endpoint,
          keys: { p256dh: json.keys.p256dh, auth: json.keys.auth },
        }),
      });

      setState("enabled");
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Could not enable alerts.",
      );
    } finally {
      setPendingAction(null);
    }
  }

  async function disableAlerts() {
    if (
      !("serviceWorker" in navigator) ||
      !("PushManager" in window)
    ) {
      setState("unsupported");
      return;
    }

    setPendingAction("disable");
    setMessage(null);

    try {
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.getSubscription();
      if (!subscription) {
        setState("idle");
        return;
      }

      await apiRequest<{ ok: true }>("/api/push/subscribe", {
        method: "DELETE",
        body: JSON.stringify({ endpoint: subscription.endpoint }),
      });

      const unsubscribed = await subscription.unsubscribe();
      if (!unsubscribed) {
        throw new Error("Browser did not release the push subscription.");
      }

      setState("idle");
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Could not disable alerts.",
      );
    } finally {
      setPendingAction(null);
    }
  }

  if (state === "checking") {
    return (
      <div className="lg:text-right">
        <p className="font-body text-[9px] font-semibold uppercase tracking-[0.24em] text-amp-grey">
          Alerts
        </p>
        <p className="mt-1.5 font-body text-[10px] uppercase tracking-[0.14em] text-amp-grey">
          Checking
        </p>
      </div>
    );
  }

  const isEnabled = state === "enabled";
  const isBusy = pendingAction !== null;

  return (
    <div className="lg:text-right">
      <p className="font-body text-[9px] font-semibold uppercase tracking-[0.24em] text-amp-grey">
        Alerts
      </p>

      {state === "unsupported" ? (
        <p className="mt-1.5 max-w-[16rem] font-body text-[10px] uppercase tracking-[0.12em] text-amp-grey">
          This browser does not support push alerts
        </p>
      ) : state === "denied" ? (
        <p className="mt-1.5 max-w-[16rem] font-body text-[10px] uppercase tracking-[0.12em] text-amp-grey">
          Notifications blocked in browser settings
        </p>
      ) : (
        <>
          <button
            type="button"
            className={alertButtonClass}
            onClick={() => void (isEnabled ? disableAlerts() : enableAlerts())}
            disabled={isBusy}
          >
            {isEnabled
              ? pendingAction === "disable"
                ? "Disabling"
                : "Disable alerts"
              : pendingAction === "enable"
                ? "Enabling"
                : "Enable alerts"}
          </button>
          {message ? (
            <p className="mt-1.5 max-w-[16rem] font-body text-[10px] uppercase tracking-[0.12em] text-amp-current-bright">
              {message}
            </p>
          ) : null}
        </>
      )}
    </div>
  );
}
