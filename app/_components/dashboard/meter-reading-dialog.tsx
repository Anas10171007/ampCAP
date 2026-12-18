"use client";

import { useId, useState, type FormEvent } from "react";
import { apiRequest } from "@/app/_lib/api-client";
import type { MeterReading } from "@/app/_lib/dashboard-types";
import { Dialog } from "./dialog";
import {
  inputClass,
  labelClass,
  primaryButton,
  secondaryButton,
} from "./controls";

export function MeterReadingDialog({
  onClose,
  onSaved,
}: {
  onClose: () => void;
  onSaved: () => Promise<void> | void;
}) {
  const idPrefix = useId();
  const [value, setValue] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const numericValue = Number(value);
    if (!Number.isFinite(numericValue) || numericValue < 0) {
      setError("Meter total must be zero or greater.");
      return;
    }

    setSaving(true);
    try {
      await apiRequest<{ reading: MeterReading }>("/api/meter-readings", {
        method: "POST",
        body: JSON.stringify({ value: numericValue }),
      });
      await onSaved();
      onClose();
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Could not log reading.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog title="Log reading" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className={labelClass} htmlFor={`${idPrefix}-value`}>
            Meter total (kWh)
          </label>
          <input
            id={`${idPrefix}-value`}
            className={`${inputClass} mt-1.5 tabular-nums`}
            type="number"
            min="0"
            step="0.01"
            inputMode="decimal"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            placeholder="0.00"
            autoFocus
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
            {saving ? "Saving" : "Log reading"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
