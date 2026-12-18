"use client";

import { useEffect, useState } from "react";
import { apiRequest } from "@/app/_lib/api-client";

type AlertState =
  | "checking"
  | "unsupported"
  | "denied"
  | "idle"
  | "busy"
  | "enabled"
  | "error";

const VAPID_PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";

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

export function PushAlerts() {
  const [state, setState] = useState<AlertState>("checking");
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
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

      if (Notification.permission === "denied") {
        if (active) setState("denied");
        return;
      }

      try {
        const registration = await navigator.serviceWorker.ready;
        const existing = await registration.pushManager.getSubscription();
        if (!active) return;
        setState(existing ? "enabled" : "idle");
      } catch {
        if (active) setState("idle");
      }
    }

    void checkExisting();
    return () => {
      active = false;
    };
  }, []);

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
      setState("error");
      setMessage("Alerts are not configured.");
      return;
    }

    setState("busy");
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
      setState("error");
      setMessage(
        error instanceof Error ? error.message : "Could not enable alerts.",
      );
    }
  }

  if (state === "checking") {
    return (
      <div className="sm:text-right">
        <p className="font-body text-[9px] font-semibold uppercase tracking-[0.24em] text-amp-grey">
          Alerts
        </p>
        <p className="mt-1.5 font-body text-[10px] uppercase tracking-[0.14em] text-amp-grey-dim">
          Checking
        </p>
      </div>
    );
  }

  return (
    <div className="sm:text-right">
      <p className="font-body text-[9px] font-semibold uppercase tracking-[0.24em] text-amp-grey">
        Alerts
      </p>

      {state === "enabled" ? (
        <p className="mt-1.5 font-body text-[10px] font-semibold uppercase tracking-[0.14em] text-amp-white">
          Alerts enabled
        </p>
      ) : state === "unsupported" ? (
        <p className="mt-1.5 max-w-[16rem] font-body text-[10px] uppercase tracking-[0.12em] text-amp-grey-dim">
          This browser does not support push alerts
        </p>
      ) : state === "denied" ? (
        <p className="mt-1.5 max-w-[16rem] font-body text-[10px] uppercase tracking-[0.12em] text-amp-grey-dim">
          Notifications blocked in browser settings
        </p>
      ) : (
        <>
          <button
            type="button"
            className="mt-1.5 inline-flex items-center justify-center border border-amp-line bg-transparent px-3 py-1.5 font-body text-[10px] font-semibold uppercase tracking-[0.18em] text-amp-white transition-colors hover:border-amp-current disabled:cursor-not-allowed disabled:opacity-40"
            onClick={() => void enableAlerts()}
            disabled={state === "busy"}
          >
            {state === "busy" ? "Enabling" : "Enable alerts"}
          </button>
          {state === "error" && message ? (
            <p className="mt-1.5 max-w-[16rem] font-body text-[10px] uppercase tracking-[0.12em] text-amp-current">
              {message}
            </p>
          ) : null}
        </>
      )}
    </div>
  );
}
