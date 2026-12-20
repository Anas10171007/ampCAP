"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useState,
  useSyncExternalStore,
} from "react";
import { apiRequest } from "@/app/_lib/api-client";
import type {
  Appliance,
  DashboardData,
  Threshold,
} from "@/app/_lib/dashboard-types";
import { formatCycleRange } from "@/app/_lib/format";
import { AccountControl } from "./account-control";
import { ApplianceDialog } from "./appliance-dialog";
import { AppliancesPanel } from "./appliances-panel";
import { ForecastHero } from "./forecast-hero";
import {
  HouseholdDataPanel,
  OnboardingPanel,
} from "./household-data";
import { MeterReadingDialog } from "./meter-reading-dialog";
import { MeterReadingsPanel } from "./meter-readings-panel";
import { PeakHoursNote } from "./peak-hours-note";
import { PushAlerts } from "./push-alerts";
import { ThresholdDialog } from "./threshold-dialog";
import { ThresholdsPanel } from "./thresholds-panel";
import { primaryButton, secondaryButton, textButton } from "./controls";

type ApplianceFormState = {
  mode: "create" | "edit";
  initial: Appliance | null;
};

type ThresholdFormState = {
  mode: "create" | "edit";
  initial: Threshold | null;
};

const DASHBOARD_REFRESH_MS = 2 * 60 * 1000;

function subscribeCircuit(onChange: () => void) {
  const query = window.matchMedia("(prefers-reduced-motion: reduce)");
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

function getCircuitSnapshot() {
  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;
  const navigatorWithMemory = navigator as Navigator & {
    deviceMemory?: number;
  };
  const cores = navigatorWithMemory.hardwareConcurrency ?? 8;
  const memory = navigatorWithMemory.deviceMemory ?? 8;
  return !reducedMotion && cores > 4 && memory > 2;
}

function getServerCircuitSnapshot() {
  return false;
}

export function DashboardScreen() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const circuitLive = useSyncExternalStore(
    subscribeCircuit,
    getCircuitSnapshot,
    getServerCircuitSnapshot,
  );
  const [applianceForm, setApplianceForm] =
    useState<ApplianceFormState | null>(null);
  const [thresholdForm, setThresholdForm] =
    useState<ThresholdFormState | null>(null);
  const [meterDialogOpen, setMeterDialogOpen] = useState(false);
  const [householdDataBusy, setHouseholdDataBusy] = useState(false);

  const reload = useCallback(async () => {
    try {
      const payload = await apiRequest<DashboardData>("/api/dashboard");
      setData(payload);
      setError(null);
    } catch (reloadError) {
      setError(
        reloadError instanceof Error
          ? reloadError.message
          : "Could not refresh dashboard.",
      );
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    apiRequest<DashboardData>("/api/dashboard", { signal: controller.signal })
      .then((payload) => {
        if (!active) return;
        setData(payload);
        setError(null);
      })
      .catch((loadError: unknown) => {
        if (!active) return;
        if (loadError instanceof Error && loadError.name === "AbortError") {
          return;
        }
        setError(
          loadError instanceof Error
            ? loadError.message
            : "Could not load dashboard.",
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

  useEffect(() => {
    let timer: number | null = null;
    let refreshInFlight = false;

    const stopPolling = () => {
      if (timer !== null) {
        window.clearInterval(timer);
        timer = null;
      }
    };

    const refresh = () => {
      if (document.visibilityState !== "visible" || refreshInFlight) return;
      refreshInFlight = true;
      void reload().finally(() => {
        refreshInFlight = false;
      });
    };

    const startPolling = () => {
      stopPolling();
      if (document.visibilityState === "visible") {
        timer = window.setInterval(refresh, DASHBOARD_REFRESH_MS);
      }
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        refresh();
        startPolling();
      } else {
        stopPolling();
      }
    };

    startPolling();
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      stopPolling();
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [reload]);

  const closeApplianceForm = useCallback(() => setApplianceForm(null), []);
  const closeThresholdForm = useCallback(() => setThresholdForm(null), []);
  const closeMeterDialog = useCallback(() => setMeterDialogOpen(false), []);

  async function deleteAppliance(appliance: Appliance) {
    if (!window.confirm(`Delete ${appliance.name}?`)) return;

    setBusyId(appliance.id);
    setError(null);
    try {
      await apiRequest<{ ok: true }>(`/api/appliances/${appliance.id}`, {
        method: "DELETE",
      });
      await reload();
    } catch (deleteError) {
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : "Could not delete appliance.",
      );
    } finally {
      setBusyId(null);
    }
  }

  async function deleteThreshold(threshold: Threshold) {
    if (!window.confirm(`Delete ${threshold.label}?`)) return;

    setBusyId(threshold.id);
    setError(null);
    try {
      await apiRequest<{ ok: true }>(`/api/thresholds/${threshold.id}`, {
        method: "DELETE",
      });
      await reload();
    } catch (deleteError) {
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : "Could not delete threshold.",
      );
    } finally {
      setBusyId(null);
    }
  }

  async function loadSampleData() {
    setHouseholdDataBusy(true);
    setError(null);
    try {
      await apiRequest<{ ok: true }>("/api/household-data", {
        method: "POST",
      });
      await reload();
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Could not load sample data.",
      );
    } finally {
      setHouseholdDataBusy(false);
    }
  }

  async function startFresh() {
    if (
      !window.confirm(
        "Clear all appliances and meter readings from this household?",
      )
    ) {
      return;
    }

    setHouseholdDataBusy(true);
    setError(null);
    try {
      await apiRequest<{ ok: true }>("/api/household-data", {
        method: "DELETE",
      });
      await reload();
    } catch (clearError) {
      setError(
        clearError instanceof Error
          ? clearError.message
          : "Could not clear household data.",
      );
    } finally {
      setHouseholdDataBusy(false);
    }
  }

  const isEmpty =
    data !== null &&
    data.appliances.length === 0 &&
    data.meterReadings.length === 0;

  return (
    <div className="relative z-10 min-h-full">
      <header className="border-b border-amp-line bg-amp-black">
        <div className="mx-auto flex max-w-6xl flex-wrap items-end justify-between gap-4 px-4 py-4 sm:px-6 sm:py-5">
          <div>
            <p className="font-body text-[9px] font-semibold uppercase tracking-[0.28em] text-amp-grey">
              Residential electricity
            </p>
            <h1 className="mt-1 font-display text-4xl font-black uppercase leading-none tracking-tight text-amp-white sm:text-5xl">
              ampCAP
            </h1>
          </div>

          <div className="grid w-full grid-cols-2 items-start gap-x-4 gap-y-4 lg:flex lg:w-auto lg:items-end lg:justify-end lg:gap-6">
            <AccountControl
              account={data ? data.account : undefined}
            />
            <PushAlerts
              key={data?.householdId ?? "pending"}
              householdId={data?.householdId}
            />

            <div className="lg:text-right">
              <p className="font-body text-[9px] font-semibold uppercase tracking-[0.24em] text-amp-grey">
                Scenario
              </p>
              <Link className={`${secondaryButton} mt-1.5`} href="/what-if">
                What if?
              </Link>
            </div>

            <div className="lg:text-right">
              <p className="font-body text-[9px] font-semibold uppercase tracking-[0.24em] text-amp-grey">
                Report
              </p>
              <a
                className={`${secondaryButton} mt-1.5`}
                href="/api/export/csv"
                download
              >
                Export report
              </a>
            </div>

            <div className="col-span-2 lg:col-span-1 lg:text-right">
              <p className="font-body text-[9px] font-semibold uppercase tracking-[0.24em] text-amp-grey">
                Cycle
              </p>
              <p className="mt-1 font-body text-[11px] uppercase tracking-[0.14em] text-amp-white">
                {data ? formatCycleRange(data.cycle) : "—"}
              </p>
              <Link
                className={`${secondaryButton} mt-1.5`}
                href="/new-cycle"
              >
                New cycle
              </Link>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-16 pt-4 sm:px-6 sm:pt-6">
        {error && data ? (
          <div
            role="alert"
            className="mb-4 flex flex-wrap items-center justify-between gap-3 border border-amp-current bg-amp-panel px-4 py-3"
          >
            <p className="font-body text-xs text-amp-current-bright">{error}</p>
            <button
              type="button"
              className={textButton}
              onClick={() => setError(null)}
            >
              Dismiss
            </button>
          </div>
        ) : null}

        {data?.cycle.overdue ? (
          <div
            role="status"
            className="mb-4 flex flex-wrap items-center justify-between gap-3 border border-amp-current bg-amp-panel px-4 py-3"
          >
            <p className="font-body text-xs text-amp-white">
              Your billing cycle may have ended — start a new one.
            </p>
            <Link className={secondaryButton} href="/new-cycle">
              New cycle
            </Link>
          </div>
        ) : null}

        {loading ? (
          <LoadingPanel />
        ) : error && !data ? (
          <ErrorPanel message={error} onRetry={reload} />
        ) : data ? (
          <div className="space-y-4">
            {isEmpty ? (
              <OnboardingPanel
                busy={householdDataBusy}
                onLoadSample={() => void loadSampleData()}
                onAddAppliance={() =>
                  setApplianceForm({ mode: "create", initial: null })
                }
              />
            ) : null}

            <ForecastHero data={data} circuitLive={circuitLive} />

            <div className="grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
              <ThresholdsPanel
                thresholds={data.thresholds}
                busyId={busyId}
                onAdd={() => setThresholdForm({ mode: "create", initial: null })}
                onEdit={(threshold) =>
                  setThresholdForm({ mode: "edit", initial: threshold })
                }
                onDelete={deleteThreshold}
              />

              <MeterReadingsPanel
                readings={data.meterReadings}
                cycle={data.cycle}
                onLog={() => setMeterDialogOpen(true)}
              />
            </div>

            <PeakHoursNote />

            <AppliancesPanel
              appliances={data.appliances}
              busyId={busyId}
              onAdd={() => setApplianceForm({ mode: "create", initial: null })}
              onEdit={(appliance) =>
                setApplianceForm({ mode: "edit", initial: appliance })
              }
              onDelete={deleteAppliance}
            />

            {!isEmpty ? (
              <HouseholdDataPanel
                busy={householdDataBusy}
                onStartFresh={() => void startFresh()}
              />
            ) : null}
          </div>
        ) : null}
      </main>

      {applianceForm ? (
        <ApplianceDialog
          key={`${applianceForm.mode}-${applianceForm.initial?.id ?? "new"}`}
          mode={applianceForm.mode}
          initial={applianceForm.initial}
          onClose={closeApplianceForm}
          onSaved={reload}
        />
      ) : null}

      {thresholdForm ? (
        <ThresholdDialog
          key={`${thresholdForm.mode}-${thresholdForm.initial?.id ?? "new"}`}
          mode={thresholdForm.mode}
          initial={thresholdForm.initial}
          onClose={closeThresholdForm}
          onSaved={reload}
        />
      ) : null}

      {meterDialogOpen ? (
        <MeterReadingDialog
          onClose={closeMeterDialog}
          onSaved={reload}
        />
      ) : null}
    </div>
  );
}

function LoadingPanel() {
  return (
    <div className="space-y-4">
      <div className="border border-amp-line bg-amp-panel p-6 sm:p-8">
        <p className="font-body text-[10px] font-semibold uppercase tracking-[0.24em] text-amp-grey">
          Loading dashboard
        </p>
        <div className="mt-5 h-24 w-3/4 bg-amp-black2 sm:h-32" />
        <div className="mt-5 h-px w-full bg-amp-line" />
        <div className="mt-4 h-3 w-40 bg-amp-black2" />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="h-44 border border-amp-line bg-amp-panel" />
        <div className="h-44 border border-amp-line bg-amp-panel" />
      </div>
    </div>
  );
}

function ErrorPanel({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => Promise<void>;
}) {
  return (
    <div className="border border-amp-line bg-amp-panel p-6 sm:p-8">
      <p className="font-body text-[10px] font-semibold uppercase tracking-[0.24em] text-amp-grey">
        Dashboard unavailable
      </p>
      <p className="mt-3 max-w-lg font-body text-sm text-amp-current-bright">{message}</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <button
          type="button"
          className={primaryButton}
          onClick={() => void onRetry()}
        >
          Retry
        </button>
        <button
          type="button"
          className={secondaryButton}
          onClick={() => window.location.reload()}
        >
          Reload page
        </button>
      </div>
    </div>
  );
}
