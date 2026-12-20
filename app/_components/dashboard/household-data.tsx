"use client";

import { primaryButton, secondaryButton } from "./controls";

export function OnboardingPanel({
  busy,
  onLoadSample,
  onAddAppliance,
}: {
  busy: boolean;
  onLoadSample: () => void;
  onAddAppliance: () => void;
}) {
  return (
    <section className="border border-amp-line bg-amp-panel p-5 sm:p-6">
      <p className="font-body text-[10px] font-semibold uppercase tracking-[0.24em] text-amp-grey">
        Household setup
      </p>
      <h2 className="mt-1 font-display text-3xl font-black uppercase leading-none tracking-tight text-amp-white">
        No appliances or readings yet
      </h2>
      <p className="mt-3 max-w-xl font-body text-xs leading-relaxed text-amp-grey">
        Load sample data or add your own appliances.
      </p>
      <div className="mt-5 flex flex-wrap gap-3">
        <button
          type="button"
          className={primaryButton}
          onClick={onLoadSample}
          disabled={busy}
        >
          {busy ? "Loading" : "Load sample data"}
        </button>
        <button
          type="button"
          className={secondaryButton}
          onClick={onAddAppliance}
          disabled={busy}
        >
          Add appliance
        </button>
      </div>
    </section>
  );
}

export function HouseholdDataPanel({
  busy,
  onStartFresh,
}: {
  busy: boolean;
  onStartFresh: () => void;
}) {
  return (
    <section className="border border-amp-line bg-amp-panel px-4 py-4 sm:px-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-black uppercase leading-none tracking-tight text-amp-white">
            Household data
          </h2>
          <p className="mt-2 font-body text-[11px] uppercase tracking-[0.12em] text-amp-grey">
            Removes appliances and meter readings from this household.
          </p>
        </div>
        <button
          type="button"
          className={secondaryButton}
          onClick={onStartFresh}
          disabled={busy}
        >
          {busy ? "Clearing" : "Start fresh with my own data"}
        </button>
      </div>
    </section>
  );
}
