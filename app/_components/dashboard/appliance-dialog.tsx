"use client";

import { useId, useState, type FormEvent } from "react";
import { APPLIANCE_LIBRARY } from "@/app/_lib/appliance-library";
import { apiRequest } from "@/app/_lib/api-client";
import type { Appliance, AppliancePayload } from "@/app/_lib/dashboard-types";
import { Dialog } from "./dialog";
import {
  inputClass,
  insetFocusRingClass,
  labelClass,
  primaryButton,
  secondaryButton,
  textButton,
} from "./controls";

export function ApplianceDialog({
  mode,
  initial,
  onClose,
  onSaved,
}: {
  mode: "create" | "edit";
  initial: Appliance | null;
  onClose: () => void;
  onSaved: () => Promise<void> | void;
}) {
  const idPrefix = useId();
  const editInitial = mode === "edit" ? initial : null;
  const [name, setName] = useState(editInitial ? editInitial.name : "");
  const [category, setCategory] = useState(
    editInitial ? (editInitial.category ?? "") : "",
  );
  const [wattage, setWattage] = useState(
    editInitial ? String(editInitial.wattage) : "",
  );
  const [hoursPerDay, setHoursPerDay] = useState(
    editInitial ? String(editInitial.hoursPerDay) : "",
  );
  const [selectedLibraryId, setSelectedLibraryId] = useState<string | null>(
    null,
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function chooseLibraryItem(item: (typeof APPLIANCE_LIBRARY)[number]) {
    setName(item.name);
    setWattage(String(item.wattage));
    setHoursPerDay(String(item.hoursPerDay));
    setSelectedLibraryId(item.id);
    setError(null);
  }

  function clearFields() {
    setName("");
    setCategory("");
    setWattage("");
    setHoursPerDay("");
    setSelectedLibraryId(null);
    setError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const trimmedName = name.trim();
    const wattageNumber = Number(wattage);
    const hoursNumber = Number(hoursPerDay);

    if (!trimmedName) {
      setError("Name is required.");
      return;
    }
    if (!Number.isInteger(wattageNumber) || wattageNumber < 1) {
      setError("Wattage must be a whole number of watts.");
      return;
    }
    if (
      !Number.isFinite(hoursNumber) ||
      hoursNumber <= 0 ||
      hoursNumber > 24
    ) {
      setError("Hours per day must be greater than 0 and at most 24.");
      return;
    }

    const payload: AppliancePayload = {
      name: trimmedName,
      category: category.trim() ? category.trim() : null,
      wattage: wattageNumber,
      hoursPerDay: hoursNumber,
    };

    setSaving(true);
    try {
      if (mode === "edit" && initial) {
        await apiRequest<{ appliance: Appliance }>(
          `/api/appliances/${initial.id}`,
          { method: "PATCH", body: JSON.stringify(payload) },
        );
      } else {
        await apiRequest<{ appliance: Appliance }>("/api/appliances", {
          method: "POST",
          body: JSON.stringify(payload),
        });
      }

      await onSaved();
      onClose();
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Could not save appliance.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog
      title={mode === "edit" ? "Edit appliance" : "Add appliance"}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {mode === "create" ? (
          <div>
            <div className="flex items-center justify-between gap-3">
              <p className={labelClass}>Quick add</p>
              <button type="button" className={textButton} onClick={clearFields}>
                Manual entry
              </button>
            </div>

            <div className="mt-2 grid max-h-60 grid-cols-1 gap-px overflow-y-auto border border-amp-line bg-amp-line sm:grid-cols-2">
              {APPLIANCE_LIBRARY.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={selectedLibraryId === item.id}
                  onClick={() => chooseLibraryItem(item)}
                  className={`bg-amp-black px-3 py-2 text-left transition-colors hover:bg-amp-black2 ${insetFocusRingClass} ${
                    selectedLibraryId === item.id
                      ? "text-amp-current-bright"
                      : "text-amp-white"
                  }`}
                >
                  <span className="block font-body text-xs">{item.name}</span>
                  <span className="mt-0.5 block font-body text-[10px] uppercase tracking-[0.12em] text-amp-grey">
                    {item.wattage} W / {item.hoursPerDay} h
                  </span>
                </button>
              ))}
            </div>
          </div>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className={labelClass} htmlFor={`${idPrefix}-name`}>
              Name
            </label>
            <input
              id={`${idPrefix}-name`}
              className={`${inputClass} mt-1.5`}
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={80}
              required
            />
          </div>

          <div className="sm:col-span-2">
            <label className={labelClass} htmlFor={`${idPrefix}-category`}>
              Category (optional)
            </label>
            <input
              id={`${idPrefix}-category`}
              className={`${inputClass} mt-1.5`}
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              maxLength={60}
            />
          </div>

          <div>
            <label className={labelClass} htmlFor={`${idPrefix}-wattage`}>
              Wattage (W)
            </label>
            <input
              id={`${idPrefix}-wattage`}
              className={`${inputClass} mt-1.5 tabular-nums`}
              type="number"
              min="1"
              step="1"
              inputMode="numeric"
              value={wattage}
              onChange={(event) => setWattage(event.target.value)}
              required
            />
          </div>

          <div>
            <label className={labelClass} htmlFor={`${idPrefix}-hours`}>
              Hours per day
            </label>
            <input
              id={`${idPrefix}-hours`}
              className={`${inputClass} mt-1.5 tabular-nums`}
              type="number"
              min="0.1"
              max="24"
              step="0.1"
              inputMode="decimal"
              value={hoursPerDay}
              onChange={(event) => setHoursPerDay(event.target.value)}
              required
            />
          </div>
        </div>

        {error ? (
          <p className="border border-amp-current px-3 py-2 font-body text-xs text-amp-current-bright">
            {error}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-amp-line pt-4">
          <button
            type="button"
            className={secondaryButton}
            onClick={onClose}
            disabled={saving}
          >
            Cancel
          </button>
          <button type="submit" className={primaryButton} disabled={saving}>
            {saving ? "Saving" : mode === "edit" ? "Save changes" : "Add appliance"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
