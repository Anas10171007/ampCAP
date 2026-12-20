"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "@/app/_lib/api-client";
import {
  formatCycleRange,
  formatForecastDelta,
  formatKwh,
} from "@/app/_lib/format";
import {
  cloneScenarioAppliances,
  forecastDifference,
  projectScenarioKwh,
  type ScenarioAppliance,
  type ScenarioApplianceInput,
  type WhatIfBaseline,
} from "@/app/_lib/what-if";
import {
  dangerButton,
  EmptyState,
  primaryButton,
  secondaryButton,
  SectionHeader,
  textButton,
} from "../dashboard/controls";
import { ScenarioApplianceDialog } from "./scenario-appliance-dialog";

type ScenarioFormState = {
  mode: "create" | "edit";
  initial: ScenarioAppliance | null;
};

function createScenarioId(): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  return `scenario-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function WhatIfScreen() {
  const [baseline, setBaseline] = useState<WhatIfBaseline | null>(null);
  const [scenario, setScenario] = useState<ScenarioAppliance[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState<ScenarioFormState | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const payload = await apiRequest<WhatIfBaseline>("/api/what-if");
      setBaseline(payload);
      setScenario(cloneScenarioAppliances(payload.appliances));
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Could not load scenario baseline.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    apiRequest<WhatIfBaseline>("/api/what-if", { signal: controller.signal })
      .then((payload) => {
        if (!active) return;
        setBaseline(payload);
        setScenario(cloneScenarioAppliances(payload.appliances));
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
            : "Could not load scenario baseline.",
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

  const closeForm = useCallback(() => setForm(null), []);

  function resetScenario() {
    if (!baseline) return;
    setScenario(cloneScenarioAppliances(baseline.appliances));
    setForm(null);
  }

  function saveAppliance(input: ScenarioApplianceInput) {
    if (!form) return;

    if (form.mode === "edit" && form.initial) {
      const targetId = form.initial.id;
      setScenario((current) =>
        current.map((appliance) =>
          appliance.id === targetId ? { ...appliance, ...input } : appliance,
        ),
      );
      return;
    }

    setScenario((current) => [
      ...current,
      { id: createScenarioId(), ...input },
    ]);
  }

  function removeAppliance(appliance: ScenarioAppliance) {
    setScenario((current) =>
      current.filter((item) => item.id !== appliance.id),
    );
  }

  const projectedKwh = baseline
    ? projectScenarioKwh(scenario, baseline.cycle.days)
    : 0;
  const deltaKwh = baseline
    ? forecastDifference(projectedKwh, baseline.forecastKwh)
    : 0;

  return (
    <div className="relative z-10 min-h-full">
      <header className="border-b border-amp-line bg-amp-black">
        <div className="mx-auto flex flex-col gap-4 px-4 py-4 sm:flex-row sm:items-end sm:justify-between sm:px-6 sm:py-5">
          <div>
            <p className="font-body text-[9px] font-semibold uppercase tracking-[0.28em] text-amp-grey">
              Scenario sandbox
            </p>
            <h1 className="mt-1 font-display text-4xl font-black uppercase leading-none tracking-tight text-amp-white sm:text-5xl">
              What if
            </h1>
          </div>

          <div className="flex flex-wrap items-end justify-between gap-4 sm:justify-end sm:gap-6">
            <div className="sm:text-right">
              <p className="font-body text-[9px] font-semibold uppercase tracking-[0.24em] text-amp-grey">
                Cycle
              </p>
              <p className="mt-1 font-body text-[11px] uppercase tracking-[0.14em] text-amp-white">
                {baseline ? formatCycleRange(baseline.cycle) : "—"}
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
        ) : error && !baseline ? (
          <ErrorPanel message={error} onRetry={reload} />
        ) : baseline ? (
          <div className="space-y-4">
            <p className="font-body text-xs leading-relaxed text-amp-grey">
              Changes here do not affect the real dashboard or alerts.
            </p>

            <section className="border border-amp-line bg-amp-panel">
              <div className="flex flex-col gap-8 p-5 sm:p-7 lg:flex-row lg:items-end lg:justify-between">
                <div className="min-w-0">
                  <p className="font-body text-[10px] font-semibold uppercase tracking-[0.28em] text-amp-grey">
                    Projected this cycle
                  </p>

                  <div className="mt-3 flex items-end gap-3">
                    <span className="block font-display text-[clamp(4.5rem,17vw,11rem)] font-black uppercase leading-[0.9] tracking-[-0.045em] text-amp-white">
                      {formatKwh(projectedKwh)}
                    </span>
                    <span className="mb-2 shrink-0 font-body text-[10px] font-semibold uppercase tracking-[0.22em] text-amp-grey">
                      kWh
                    </span>
                  </div>

                  <p className="mt-4 font-body text-xs leading-relaxed text-amp-white sm:text-sm">
                    {formatForecastDelta(deltaKwh, baseline.forecastKwh)}
                  </p>
                  <p className="mt-2 font-body text-[10px] uppercase tracking-[0.18em] text-amp-grey">
                    {formatCycleRange(baseline.cycle)} / {baseline.cycle.days} days
                  </p>
                </div>

                <div className="flex flex-wrap items-end gap-x-8 gap-y-4 border-t border-amp-line pt-4 lg:flex-col lg:items-end lg:border-t-0 lg:pt-0">
                  <div className="sm:text-right">
                    <p className="font-body text-[10px] font-semibold uppercase tracking-[0.24em] text-amp-grey">
                      Current forecast
                    </p>
                    <p className="mt-2 font-body text-lg tabular-nums text-amp-white">
                      {formatKwh(baseline.forecastKwh)}{" "}
                      <span className="font-body text-[10px] uppercase tracking-[0.16em] text-amp-grey">
                        kWh
                      </span>
                    </p>
                  </div>
                  <button
                    type="button"
                    className={secondaryButton}
                    onClick={resetScenario}
                  >
                    Reset to current
                  </button>
                </div>
              </div>
            </section>

            <section className="border border-amp-line bg-amp-panel">
              <SectionHeader
                title="Scenario appliances"
                meta={`${scenario.length} total`}
                action={
                  <button
                    type="button"
                    className={secondaryButton}
                    onClick={() => setForm({ mode: "create", initial: null })}
                  >
                    Add appliance
                  </button>
                }
              />

              {scenario.length === 0 ? (
                <EmptyState>No appliances in this scenario.</EmptyState>
              ) : (
                <div className="divide-y divide-amp-line">
                  {scenario.map((appliance) => {
                    const dailyKwh =
                      (appliance.wattage * appliance.hoursPerDay) / 1000;

                    return (
                      <article
                        key={appliance.id}
                        className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                            <h2 className="font-display text-2xl font-black uppercase leading-none tracking-tight text-amp-white">
                              {appliance.name}
                            </h2>
                            {appliance.category ? (
                              <span className="font-body text-[9px] font-semibold uppercase tracking-[0.2em] text-amp-grey">
                                {appliance.category}
                              </span>
                            ) : null}
                          </div>

                          <p className="mt-2 font-body text-[11px] uppercase tracking-[0.12em] text-amp-grey">
                            <span className="tabular-nums text-amp-white">
                              {appliance.wattage} W
                            </span>
                            <span className="px-2 text-amp-grey">/</span>
                            <span className="tabular-nums text-amp-white">
                              {appliance.hoursPerDay} h/day
                            </span>
                            <span className="px-2 text-amp-grey">/</span>
                            <span className="tabular-nums">
                              {formatKwh(dailyKwh)} kWh/day
                            </span>
                          </p>
                        </div>

                        <div className="flex shrink-0 items-center gap-3 sm:gap-2">
                          <button
                            type="button"
                            className={textButton}
                            onClick={() =>
                              setForm({
                                mode: "edit",
                                initial: appliance,
                              })
                            }
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className={dangerButton}
                            onClick={() => removeAppliance(appliance)}
                          >
                            Remove
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        ) : null}
      </main>

      {form && baseline ? (
        <ScenarioApplianceDialog
          key={`${form.mode}-${form.initial?.id ?? "new"}`}
          mode={form.mode}
          initial={form.initial}
          onClose={closeForm}
          onSave={saveAppliance}
        />
      ) : null}
    </div>
  );
}

function LoadingPanel() {
  return (
    <div className="border border-amp-line bg-amp-panel p-6 sm:p-8">
      <p className="font-body text-[10px] font-semibold uppercase tracking-[0.24em] text-amp-grey">
        Loading scenario
      </p>
      <div className="mt-5 h-24 w-3/4 bg-amp-black2 sm:h-32" />
      <div className="mt-5 h-px w-full bg-amp-line" />
      <div className="mt-4 h-3 w-40 bg-amp-black2" />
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
        Scenario unavailable
      </p>
      <p className="mt-3 max-w-lg font-body text-sm text-amp-current-bright">
        {message}
      </p>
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
