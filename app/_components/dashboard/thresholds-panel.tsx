import type { Threshold } from "@/app/_lib/dashboard-types";
import {
  formatPercent,
  formatSignedKwh,
  formatThresholdCountdown,
} from "@/app/_lib/format";
import {
  dangerButton,
  EmptyState,
  secondaryButton,
  SectionHeader,
  textButton,
} from "./controls";

export function ThresholdsPanel({
  thresholds,
  busyId,
  onAdd,
  onEdit,
  onDelete,
}: {
  thresholds: Threshold[];
  busyId: string | null;
  onAdd: () => void;
  onEdit: (threshold: Threshold) => void;
  onDelete: (threshold: Threshold) => void;
}) {
  return (
    <section className="border border-amp-line bg-amp-panel">
      <SectionHeader
        title="Thresholds"
        meta={`${thresholds.length} total`}
        action={
          <button type="button" className={secondaryButton} onClick={onAdd}>
            Add threshold
          </button>
        }
      />

      {thresholds.length === 0 ? (
        <EmptyState>No thresholds added.</EmptyState>
      ) : (
        <div className="grid grid-cols-1 gap-px bg-amp-line sm:grid-cols-2">
          {thresholds.map((threshold, index) => {
            const exceeded = threshold.proximity.exceeded;
            const spansFullRow =
              thresholds.length % 2 === 1 && index === thresholds.length - 1;

            return (
              <article
                key={threshold.id}
                className={`bg-amp-panel px-4 py-4 sm:px-5 ${
                  spansFullRow ? "sm:col-span-2" : ""
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3
                      className={`font-display text-2xl font-black uppercase leading-none tracking-tight ${
                        exceeded ? "text-amp-current-bright" : "text-amp-white"
                      }`}
                    >
                      {threshold.label}
                    </h3>
                    <p className="mt-2 font-body text-[10px] uppercase tracking-[0.18em] text-amp-grey">
                      Limit {threshold.unitValue} kWh
                    </p>
                    <p className="mt-2 font-body text-[11px] leading-relaxed text-amp-grey">
                      {formatThresholdCountdown(threshold)}
                    </p>
                  </div>

                  {threshold.isFixed ? (
                    <span className="shrink-0 border border-amp-line px-2 py-1 font-body text-[9px] font-semibold uppercase tracking-[0.18em] text-amp-grey">
                      Fixed
                    </span>
                  ) : (
                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        className={textButton}
                        onClick={() => onEdit(threshold)}
                        disabled={busyId === threshold.id}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className={dangerButton}
                        onClick={() => onDelete(threshold)}
                        disabled={busyId === threshold.id}
                      >
                        Delete
                      </button>
                    </div>
                  )}
                </div>

                <div className="mt-5 grid grid-cols-2 gap-4 border-t border-amp-line pt-3">
                  <div>
                    <p className="font-body text-[9px] uppercase tracking-[0.18em] text-amp-grey">
                      {exceeded ? "Over limit" : "Remaining"}
                    </p>
                    <p
                      className={`mt-1 font-body text-sm tabular-nums ${
                        exceeded ? "text-amp-current-bright" : "text-amp-white"
                      }`}
                    >
                      {formatSignedKwh(threshold.proximity.remainingKwh)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-body text-[9px] uppercase tracking-[0.18em] text-amp-grey">
                      Of limit
                    </p>
                    <p
                      className={`mt-1 font-body text-sm tabular-nums ${
                        exceeded ? "text-amp-current-bright" : "text-amp-white"
                      }`}
                    >
                      {formatPercent(threshold.proximity.percentOfThreshold)}
                    </p>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
