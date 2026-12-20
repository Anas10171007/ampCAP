"use client";

import Link from "next/link";
import { signOut } from "next-auth/react";
import { useState } from "react";
import { apiRequest } from "@/app/_lib/api-client";
import type { Account } from "@/app/_lib/dashboard-types";
import { secondaryButton, textButton } from "./controls";

const eyebrowClass =
  "font-body text-[9px] font-semibold uppercase tracking-[0.24em] text-amp-grey";

/**
 * Best-effort removal of this browser's push subscription before signing out,
 * so alerts owned by the signed-out household are not delivered to a browser
 * someone else may use next. Failures never block sign-out.
 */
async function releaseBrowserPushSubscription() {
  if (!("serviceWorker" in navigator) || !("PushManager" in window)) return;

  try {
    const registration = await navigator.serviceWorker.getRegistration();
    if (!registration) return;
    const subscription = await registration.pushManager.getSubscription();
    if (!subscription) return;

    try {
      await apiRequest<{ ok: true }>("/api/push/subscribe", {
        method: "DELETE",
        body: JSON.stringify({ endpoint: subscription.endpoint }),
      });
    } catch {
      // The browser unsubscribe below still releases this device's endpoint.
    }

    try {
      await subscription.unsubscribe();
    } catch {
      // Sign-out must continue even if the browser refuses to unsubscribe.
    }
  } catch {
    // Sign-out must continue when service worker state is unavailable.
  }
}

export function AccountControl({
  account,
}: {
  /** undefined while the dashboard is loading, null when signed out. */
  account: Account | null | undefined;
}) {
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSignOut() {
    if (signingOut) return;
    setSigningOut(true);
    setError(null);

    try {
      await releaseBrowserPushSubscription();
      await signOut({ redirectTo: "/" });
    } catch {
      setError("Could not sign out.");
      setSigningOut(false);
    }
  }

  if (account === undefined) {
    return (
      <div className="min-w-0 lg:text-right">
        <p className={eyebrowClass}>Account</p>
        <p className="mt-1.5 font-body text-[10px] uppercase tracking-[0.14em] text-amp-grey">
          —
        </p>
      </div>
    );
  }

  if (account === null) {
    return (
      <div className="min-w-0 lg:text-right">
        <p className={eyebrowClass}>Account</p>
        <Link href="/login" className={`${secondaryButton} mt-1.5`}>
          Continue with Google
        </Link>
      </div>
    );
  }

  const displayName = account.name?.trim() || account.email;
  const showEmail = displayName !== account.email;

  return (
    <div className="min-w-0 lg:text-right">
      <p className={eyebrowClass}>Account</p>
      <p
        className="mt-1.5 max-w-[14rem] truncate font-body text-[10px] uppercase tracking-[0.14em] text-amp-white"
        title={displayName}
      >
        {displayName}
      </p>
      {showEmail ? (
        <p
          className="max-w-[14rem] truncate font-body text-[10px] tracking-[0.04em] text-amp-grey"
          title={account.email}
        >
          {account.email}
        </p>
      ) : null}
      <button
        type="button"
        className={`${textButton} mt-0.5`}
        onClick={() => void handleSignOut()}
        disabled={signingOut}
      >
        {signingOut ? "Signing out" : "Sign out"}
      </button>
      {error ? (
        <p className="mt-1 max-w-[14rem] font-body text-[10px] text-amp-current-bright">
          {error}
        </p>
      ) : null}
    </div>
  );
}
