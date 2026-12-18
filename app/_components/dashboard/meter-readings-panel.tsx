import type { DashboardCycle, MeterReading } from "@/app/_lib/dashboard-types";
import { formatKwh, formatReadingTime } from "@/app/_lib/format";
import { EmptyState, secondaryButton, SectionHeader } from "./controls";

export function MeterReadingsPanel({
  readings,
  cycle,
  onLog,
}: {
  readings: MeterReading[];
  cycle: DashboardCycle;
  onLog: () => void;
}) {
  const start = new Date(cycle.start).getTime();
  const end = new Date(cycle.end).getTime();

  const currentReadings = readings
    .filter((reading) => {
      const loggedAt = new Date(reading.loggedAt).getTime();
      return loggedAt >= start && loggedAt < end;
    })
    .sort(
      (a, b) =>
        new Date(b.loggedAt).getTime() - new Date(a.loggedAt).getTime(),
    );

  return (
    <section className="border border-amp-line bg-amp-panel">
      <SectionHeader
        title="Meter readings"
        meta={`${currentReadings.length} this cycle`}
        action={
          <button type="button" className={secondaryButton} onClick={onLog}>
            Log reading
          </button>
        }
      />

      {currentReadings.length === 0 ? (
        <EmptyState>No readings this cycle.</EmptyState>
      ) : (
        <div className="divide-y divide-amp-line">
          {currentReadings.map((reading) => (
            <div
              key={reading.id}
              className="flex items-baseline justify-between gap-4 px-4 py-3 sm:px-5"
            >
              <p className="font-body text-[10px] uppercase tracking-[0.14em] text-amp-grey">
                {formatReadingTime(reading.loggedAt)}
              </p>
              <p className="shrink-0 font-body text-sm tabular-nums text-amp-white">
                {formatKwh(reading.value)}{" "}
                <span className="text-[9px] uppercase tracking-[0.16em] text-amp-grey-dim">
                  kWh
                </span>
              </p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
