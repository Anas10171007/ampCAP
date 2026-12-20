"use client";

import { signIn } from "next-auth/react";
import { useState } from "react";

const buttonClass =
  "inline-flex w-full items-center justify-center gap-3 border border-amp-line bg-amp-white px-4 py-3 font-body text-sm font-semibold text-amp-black transition-colors hover:border-amp-current focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amp-white disabled:cursor-not-allowed disabled:opacity-40";

function GoogleMark() {
  return (
    <span
      aria-hidden="true"
      className="flex h-5 w-5 shrink-0 items-center justify-center bg-amp-white"
    >
      <svg viewBox="0 0 18 18" className="h-[18px] w-[18px]">
        <path
          fill="#4285F4"
          d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.71-1.57 2.68-3.89 2.68-6.62Z"
        />
        <path
          fill="#34A853"
          d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.81.54-1.84.86-3.04.86-2.34 0-4.32-1.58-5.03-3.7H.96v2.33A9 9 0 0 0 9 18Z"
        />
        <path
          fill="#FBBC05"
          d="M3.97 10.72a5.41 5.41 0 0 1 0-3.44V4.95H.96a9 9 0 0 0 0 8.1l3.01-2.33Z"
        />
        <path
          fill="#EA4335"
          d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.59A9 9 0 0 0 .96 4.95l3.01 2.33C4.68 5.16 6.66 3.58 9 3.58Z"
        />
      </svg>
    </span>
  );
}

export function GoogleSignInButton() {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSignIn() {
    if (submitting) return;
    setSubmitting(true);
    setError(null);

    try {
      await signIn("google", { redirectTo: "/" });
    } catch {
      setError("Could not start Google sign-in.");
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-3">
      <button
        type="button"
        className={buttonClass}
        onClick={() => void handleSignIn()}
        disabled={submitting}
        aria-busy={submitting}
      >
        <GoogleMark />
        Continue with Google
      </button>
      {error ? (
        <p
          role="alert"
          className="border border-amp-current bg-amp-black px-3 py-2 font-body text-xs text-amp-current-bright"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}
