"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState, type FormEvent } from "react";
import { apiRequest } from "@/app/_lib/api-client";
import {
  EMAIL_MAX_LENGTH,
  PASSWORD_MAX_BYTES,
  PASSWORD_MIN_LENGTH,
  isValidEmail,
  passwordByteLength,
} from "@/app/_lib/auth-validation";
import {
  focusRingClass,
  inputClass,
  labelClass,
  primaryButton,
} from "../dashboard/controls";

const linkClass = `font-body text-xs font-semibold text-amp-white underline decoration-amp-line underline-offset-4 transition-colors hover:decoration-amp-white ${focusRingClass}`;

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const router = useRouter();
  const idPrefix = useId();
  const isSignup = mode === "signup";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail) {
      setError("Email is required.");
      return;
    }
    if (normalizedEmail.length > EMAIL_MAX_LENGTH) {
      setError(`Email must be at most ${EMAIL_MAX_LENGTH} characters.`);
      return;
    }
    if (!isValidEmail(normalizedEmail)) {
      setError("Enter a valid email address.");
      return;
    }
    if (!password) {
      setError("Password is required.");
      return;
    }

    if (isSignup) {
      if (password.length < PASSWORD_MIN_LENGTH) {
        setError(
          `Password must be at least ${PASSWORD_MIN_LENGTH} characters.`,
        );
        return;
      }
      if (passwordByteLength(password) > PASSWORD_MAX_BYTES) {
        setError(`Password must be at most ${PASSWORD_MAX_BYTES} bytes.`);
        return;
      }
      if (password !== confirmPassword) {
        setError("Passwords do not match.");
        return;
      }
    }

    setSubmitting(true);
    try {
      await apiRequest<{ user: { email: string } }>(
        isSignup ? "/api/auth/signup" : "/api/auth/login",
        {
          method: "POST",
          body: JSON.stringify({ email: normalizedEmail, password }),
        },
      );
      router.replace("/");
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : isSignup
            ? "Could not create account."
            : "Could not log in.",
      );
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      {isSignup ? (
        <p className="font-body text-xs leading-relaxed text-amp-grey">
          This browser&apos;s household is saved to the account you create.
        </p>
      ) : null}

      <div>
        <label className={labelClass} htmlFor={`${idPrefix}-email`}>
          Email
        </label>
        <input
          id={`${idPrefix}-email`}
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          className={`${inputClass} mt-1.5`}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          maxLength={EMAIL_MAX_LENGTH}
          disabled={submitting}
          required
        />
      </div>

      <div>
        <label className={labelClass} htmlFor={`${idPrefix}-password`}>
          Password
        </label>
        <input
          id={`${idPrefix}-password`}
          name="password"
          type="password"
          autoComplete={isSignup ? "new-password" : "current-password"}
          className={`${inputClass} mt-1.5`}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          {...(isSignup
            ? { minLength: PASSWORD_MIN_LENGTH, maxLength: PASSWORD_MAX_BYTES }
            : {})}
          disabled={submitting}
          required
        />
        {isSignup ? (
          <p className="mt-1.5 font-body text-[10px] uppercase tracking-[0.12em] text-amp-grey">
            At least {PASSWORD_MIN_LENGTH} characters
          </p>
        ) : null}
      </div>

      {isSignup ? (
        <div>
          <label className={labelClass} htmlFor={`${idPrefix}-confirm`}>
            Confirm password
          </label>
          <input
            id={`${idPrefix}-confirm`}
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            className={`${inputClass} mt-1.5`}
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            minLength={PASSWORD_MIN_LENGTH}
            maxLength={PASSWORD_MAX_BYTES}
            disabled={submitting}
            required
          />
        </div>
      ) : null}

      {error ? (
        <p
          role="alert"
          className="border border-amp-current bg-amp-black px-3 py-2 font-body text-xs text-amp-current-bright"
        >
          {error}
        </p>
      ) : null}

      <button
        type="submit"
        className={`${primaryButton} w-full py-2.5`}
        disabled={submitting}
      >
        {isSignup
          ? submitting
            ? "Creating account"
            : "Create account"
          : submitting
            ? "Logging in"
            : "Log in"}
      </button>

      <div className="border-t border-amp-line pt-4">
        {isSignup ? (
          <p className="font-body text-xs text-amp-grey">
            Already have an account?{" "}
            <Link href="/login" className={linkClass}>
              Log in
            </Link>
          </p>
        ) : (
          <p className="font-body text-xs text-amp-grey">
            No account?{" "}
            <Link href="/signup" className={linkClass}>
              Create account
            </Link>
          </p>
        )}
      </div>
    </form>
  );
}
