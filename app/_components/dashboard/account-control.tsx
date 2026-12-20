"use client";

import Link from "next/link";
import { signOut } from "next-auth/react";
import { useState } from "react";
import type { Account } from "@/app/_lib/dashboard-types";
import { secondaryButton, textButton } from "./controls";

const eyebrowClass =
  "font-body text-[9px] font-semibold uppercase tracking-[0.24em] text-amp-grey";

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
      await signOut({ redirectTo: "/" });
    } catch {
      setError("Could not sign out.");
      setSigningOut(false);
    }
  }

  if (account === undefined) {
    return (
      <div className="min-w-0 sm:text-right">
        <p className={eyebrowClass}>Account</p>
        <p className="mt-1.5 font-body text-[10px] uppercase tracking-[0.14em] text-amp-grey">
          —
        </p>
      </div>
    );
  }

  if (account === null) {
    return (
      <div className="min-w-0 sm:text-right">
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
    <div className="min-w-0 sm:text-right">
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
