"use client";

import { useId, useState, type FormEvent } from "react";
import { apiRequest } from "@/app/_lib/api-client";
import type { Threshold, ThresholdPayload } from "@/app/_lib/dashboard-types";
import { Dialog } from "./dialog";
import {
  inputClass,
  labelClass,
  primaryButton,
  secondaryButton,
} from "./controls";

export function ThresholdDialog({
  mode,
  initial,
  onClose,
  onSaved,
}: {
  mode: "create" | "edit";
  initial: Threshold | null;
  onClose: () => void;
  onSaved: () => Promise<void> | void;
}) {
  const idPrefix = useId();
  const editInitial = mode === "edit" ? initial : null;
  const [label, setLabel] = useState(editInitial ? editInitial.label : "");
  const [unitValue, setUnitValue] = useState(
    editInitial ? String(editInitial.unitValue) : "",
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const trimmedLabel = label.trim();
    const numericValue = Number(unitValue);

    if (!trimmedLabel) {
      setError("Label is required.");
      return;
    }
    if (!Number.isInteger(numericValue) || numericValue < 1) {
      setError("Limit must be a whole number of kWh.");
      return;
    }

    const payload: ThresholdPayload = {
      label: trimmedLabel,
      unitValue: numericValue,
    };

    setSaving(true);
    try {
      if (mode === "edit" && initial) {
        await apiRequest<{ threshold: Threshold }>(
          `/api/thresholds/${initial.id}`,
          { method: "PATCH", body: JSON.stringify(payload) },
        );
      } else {
        await apiRequest<{ threshold: Threshold }>("/api/thresholds", {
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
          : "Could not save threshold.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog
      title={mode === "edit" ? "Edit threshold" : "Add threshold"}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className={labelClass} htmlFor={`${idPrefix}-label`}>
            Label
          </label>
          <input
            id={`${idPrefix}-label`}
            className={`${inputClass} mt-1.5`}
            value={label}
            onChange={(event) => setLabel(event.target.value)}
            maxLength={80}
            autoFocus
            required
          />
        </div>

        <div>
          <label className={labelClass} htmlFor={`${idPrefix}-unit-value`}>
            Limit (kWh)
          </label>
          <input
            id={`${idPrefix}-unit-value`}
            className={`${inputClass} mt-1.5 tabular-nums`}
            type="number"
            min="1"
            step="1"
            inputMode="numeric"
            value={unitValue}
            onChange={(event) => setUnitValue(event.target.value)}
            required
          />
        </div>

        {error ? (
          <p className="border border-amp-current px-3 py-2 font-body text-xs text-amp-current">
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
            {saving ? "Saving" : mode === "edit" ? "Save changes" : "Add threshold"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
