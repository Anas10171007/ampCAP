import type { Appliance } from "@/app/_lib/dashboard-types";
import { formatKwh } from "@/app/_lib/format";
import {
  dangerButton,
  EmptyState,
  secondaryButton,
  SectionHeader,
  textButton,
} from "./controls";

export function AppliancesPanel({
  appliances,
  busyId,
  onAdd,
  onEdit,
  onDelete,
}: {
  appliances: Appliance[];
  busyId: string | null;
  onAdd: () => void;
  onEdit: (appliance: Appliance) => void;
  onDelete: (appliance: Appliance) => void;
}) {
  const ranked = appliances
    .map((appliance, originalIndex) => ({
      appliance,
      originalIndex,
      dailyKwh: (appliance.wattage * appliance.hoursPerDay) / 1000,
    }))
    .sort((a, b) => b.dailyKwh - a.dailyKwh || a.originalIndex - b.originalIndex);

  return (
    <section className="border border-amp-line bg-amp-panel">
      <SectionHeader
        title="Appliances"
        meta={`${appliances.length} total`}
        action={
          <button type="button" className={secondaryButton} onClick={onAdd}>
            Add appliance
          </button>
        }
      />

      {appliances.length === 0 ? (
        <EmptyState>No appliances added.</EmptyState>
      ) : (
        <div className="divide-y divide-amp-line">
          {ranked.map(({ appliance, dailyKwh }, index) => {
            const callout =
              dailyKwh > 0 && index < 2
                ? index === 0
                  ? "Biggest consumer"
                  : "Second biggest consumer"
                : null;

            return (
              <article
                key={appliance.id}
                className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <h3 className="font-display text-2xl font-black uppercase leading-none tracking-tight text-amp-white">
                      {appliance.name}
                    </h3>
                    {appliance.category ? (
                      <span className="font-body text-[9px] font-semibold uppercase tracking-[0.2em] text-amp-grey">
                        {appliance.category}
                      </span>
                    ) : null}
                    {callout ? (
                      <span
                        className={`px-2 py-1 font-body text-[9px] font-semibold uppercase tracking-[0.18em] ${
                          index === 0
                            ? "bg-amp-white text-amp-black"
                            : "border border-amp-white text-amp-white"
                        }`}
                      >
                        {callout}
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
                    onClick={() => onEdit(appliance)}
                    disabled={busyId === appliance.id}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className={dangerButton}
                    onClick={() => onDelete(appliance)}
                    disabled={busyId === appliance.id}
                  >
                    Delete
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
