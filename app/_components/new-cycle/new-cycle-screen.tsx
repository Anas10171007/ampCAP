"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useId,
  useState,
  type FormEvent,
} from "react";
import { apiRequest } from "@/app/_lib/api-client";
import type { DashboardCycle } from "@/app/_lib/dashboard-types";
import { formatCycleRange } from "@/app/_lib/format";
import {
  inputClass,
  labelClass,
  primaryButton,
  secondaryButton,
} from "../dashboard/controls";

type CyclePrefill = {
  meterId: string | null;
  meterOwnerName: string | null;
  cycleStartDate: string | null;
  today: string;
  cycle: DashboardCycle;
};

export function NewCycleScreen() {
  const router = useRouter();
  const idPrefix = useId();

  const [prefill, setPrefill] = useState<CyclePrefill | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [cycleStartDate, setCycleStartDate] = useState("");
  const [cycleStartReading, setCycleStartReading] = useState("");
  const [meterId, setMeterId] = useState("");
  const [meterOwnerName, setMeterOwnerName] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  function applyPrefill(payload: CyclePrefill) {
    setPrefill(payload);
    setCycleStartDate(payload.today);
    setMeterId(payload.meterId ?? "");
    setMeterOwnerName(payload.meterOwnerName ?? "");
    setLoadError(null);
  }

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    apiRequest<CyclePrefill>("/api/cycle", { signal: controller.signal })
      .then((payload) => {
        if (!active) return;
        applyPrefill(payload);
      })
      .catch((loadFailure: unknown) => {
        if (!active) return;
        if (
          loadFailure instanceof Error &&
          loadFailure.name === "AbortError"
        ) {
          return;
        }
        setLoadError(
          loadFailure instanceof Error
            ? loadFailure.message
            : "Could not load cycle details.",
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    if (cycleStartDate.trim().length === 0) {
      setFormError("Enter a valid cycle start date.");
      return;
    }
    if (cycleStartReading.trim().length === 0) {
      setFormError("Enter a starting meter reading.");
      return;
    }

    const numericReading = Number(cycleStartReading);
    if (!Number.isFinite(numericReading) || numericReading < 0) {
      setFormError("Starting meter reading must be zero or greater.");
      return;
    }

    setSaving(true);
    try {
      await apiRequest<{ reading: unknown }>("/api/cycle", {
        method: "POST",
        body: JSON.stringify({
          cycleStartDate,
          cycleStartReading: numericReading,
          meterId,
          meterOwnerName,
        }),
      });
      router.push("/dashboard");
      router.refresh();
    } catch (submitError) {
      setFormError(
        submitError instanceof Error
          ? submitError.message
          : "Could not start a new cycle.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="relative z-10 min-h-full">
      <header className="border-b border-amp-line bg-amp-black">
        <div className="mx-auto flex flex-col gap-4 px-4 py-4 sm:flex-row sm:items-end sm:justify-between sm:px-6 sm:py-5">
          <div>
            <p className="font-body text-[9px] font-semibold uppercase tracking-[0.28em] text-amp-grey">
              Billing cycle
            </p>
            <h1 className="mt-1 font-display text-4xl font-black uppercase leading-none tracking-tight text-amp-white sm:text-5xl">
              New cycle
            </h1>
          </div>

          <div className="flex flex-wrap items-end justify-between gap-4 sm:justify-end sm:gap-6">
            <div className="sm:text-right">
              <p className="font-body text-[9px] font-semibold uppercase tracking-[0.24em] text-amp-grey">
                Current cycle
              </p>
              <p className="mt-1 font-body text-[11px] uppercase tracking-[0.14em] text-amp-white">
                {prefill ? formatCycleRange(prefill.cycle) : "—"}
              </p>
            </div>
            <Link href="/dashboard" className={secondaryButton}>
              Back to dashboard
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-16 pt-4 sm:px-6 sm:pt-6">
        {loading ? (
          <LoadingPanel />
        ) : loadError && !prefill ? (
          <ErrorPanel message={loadError} />
        ) : prefill ? (
          <form
            onSubmit={handleSubmit}
            className="max-w-2xl space-y-5 border border-amp-line bg-amp-panel p-5 sm:p-7"
          >
            <div>
              <label className={labelClass} htmlFor={`${idPrefix}-date`}>
                Cycle start date
              </label>
              <input
                id={`${idPrefix}-date`}
                className={`${inputClass} mt-1.5`}
                type="date"
                max={prefill.today}
                value={cycleStartDate}
                onChange={(event) => setCycleStartDate(event.target.value)}
                required
              />
            </div>

            <div>
              <label
                className={labelClass}
                htmlFor={`${idPrefix}-reading`}
              >
                Starting meter reading (kWh)
              </label>
              <input
                id={`${idPrefix}-reading`}
                className={`${inputClass} mt-1.5 tabular-nums`}
                type="number"
                min="0"
                step="0.01"
                inputMode="decimal"
                value={cycleStartReading}
                onChange={(event) =>
                  setCycleStartReading(event.target.value)
                }
                placeholder="0.00"
                required
              />
            </div>

            <div>
              <label className={labelClass} htmlFor={`${idPrefix}-meter-id`}>
                Meter ID (optional)
              </label>
              <input
                id={`${idPrefix}-meter-id`}
                className={`${inputClass} mt-1.5`}
                type="text"
                maxLength={60}
                value={meterId}
                onChange={(event) => setMeterId(event.target.value)}
                autoComplete="off"
              />
            </div>

            <div>
              <label
                className={labelClass}
                htmlFor={`${idPrefix}-meter-owner`}
              >
                Meter owner name (optional)
              </label>
              <input
                id={`${idPrefix}-meter-owner`}
                className={`${inputClass} mt-1.5`}
                type="text"
                maxLength={80}
                value={meterOwnerName}
                onChange={(event) => setMeterOwnerName(event.target.value)}
                autoComplete="off"
              />
            </div>

            {formError ? (
              <p
                role="alert"
                className="border border-amp-current px-3 py-2 font-body text-xs text-amp-current-bright"
              >
                {formError}
              </p>
            ) : null}

            <div className="flex flex-wrap items-center justify-end gap-3 border-t border-amp-line pt-4">
              <Link href="/dashboard" className={secondaryButton}>
                Cancel
              </Link>
              <button type="submit" className={primaryButton} disabled={saving}>
                {saving ? "Starting" : "Start new cycle"}
              </button>
            </div>
          </form>
        ) : null}
      </main>
    </div>
  );
}

function LoadingPanel() {
  return (
    <div className="max-w-2xl border border-amp-line bg-amp-panel p-6 sm:p-8">
      <p className="font-body text-[10px] font-semibold uppercase tracking-[0.24em] text-amp-grey">
        Loading cycle details
      </p>
      <div className="mt-5 h-10 w-full bg-amp-black2" />
      <div className="mt-4 h-10 w-full bg-amp-black2" />
      <div className="mt-4 h-10 w-2/3 bg-amp-black2" />
    </div>
  );
}

function ErrorPanel({ message }: { message: string }) {
  return (
    <div className="max-w-2xl border border-amp-line bg-amp-panel p-6 sm:p-8">
      <p className="font-body text-[10px] font-semibold uppercase tracking-[0.24em] text-amp-grey">
        Cycle unavailable
      </p>
      <p className="mt-3 max-w-lg font-body text-sm text-amp-current-bright">
        {message}
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <button
          type="button"
          className={primaryButton}
          onClick={() => window.location.reload()}
        >
          Reload page
        </button>
        <Link href="/dashboard" className={secondaryButton}>
          Back to dashboard
        </Link>
      </div>
    </div>
  );
}
