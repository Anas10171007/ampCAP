"use client";

import Link from "next/link";
import { useState } from "react";
import { apiRequest } from "@/app/_lib/api-client";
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
  const [loggingOut, setLoggingOut] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function logout() {
    setLoggingOut(true);
    setError(null);

    try {
      await apiRequest<{ ok: true }>("/api/auth/logout", { method: "POST" });
      window.location.reload();
    } catch (logoutError) {
      setError(
        logoutError instanceof Error
          ? logoutError.message
          : "Could not log out.",
      );
      setLoggingOut(false);
    }
  }

  if (account === undefined) {
    return (
      <div className="sm:text-right">
        <p className={eyebrowClass}>Account</p>
        <p className="mt-1.5 font-body text-[10px] uppercase tracking-[0.14em] text-amp-grey">
          —
        </p>
      </div>
    );
  }

  if (account === null) {
    return (
      <div className="sm:text-right">
        <p className={eyebrowClass}>Account</p>
        <Link href="/login" className={`${secondaryButton} mt-1.5`}>
          Log in
        </Link>
      </div>
    );
  }

  return (
    <div className="sm:text-right">
      <p className={eyebrowClass}>Account</p>
      <p
        className="mt-1.5 max-w-[14rem] truncate font-body text-[10px] uppercase tracking-[0.14em] text-amp-white"
        title={account.email}
      >
        {account.email}
      </p>
      <button
        type="button"
        className={`${textButton} mt-0.5`}
        onClick={() => void logout()}
        disabled={loggingOut}
      >
        {loggingOut ? "Logging out" : "Log out"}
      </button>
      {error ? (
        <p className="mt-1 max-w-[14rem] font-body text-[10px] text-amp-current-bright">
          {error}
        </p>
      ) : null}
    </div>
  );
}
