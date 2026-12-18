import type { DashboardData } from "@/app/_lib/dashboard-types";
import { formatCycleRange, formatKwh } from "@/app/_lib/format";
import { CircuitTrace } from "./circuit-trace";

export function ForecastHero({
  data,
  circuitLive,
}: {
  data: DashboardData;
  circuitLive: boolean;
}) {
  const poor = data.confidence === "poor";

  return (
    <section className="relative overflow-hidden border border-amp-line bg-amp-panel">
      <CircuitTrace live={circuitLive} />

      <div className="relative z-10 flex flex-col gap-8 p-5 sm:p-7 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <p className="font-body text-[10px] font-semibold uppercase tracking-[0.28em] text-amp-grey">
            Projected this cycle
          </p>

          <div className="mt-3 flex items-end gap-3 overflow-hidden">
            <span className="block translate-y-[0.06em] font-display text-[clamp(4.5rem,17vw,11rem)] font-black uppercase leading-[0.62] tracking-[-0.045em] text-amp-white">
              {formatKwh(data.forecastKwh)}
            </span>
            <span className="mb-2 shrink-0 font-body text-[10px] font-semibold uppercase tracking-[0.22em] text-amp-grey">
              kWh
            </span>
          </div>

          <p className="mt-4 font-body text-[10px] uppercase tracking-[0.18em] text-amp-grey-dim">
            {formatCycleRange(data.cycle)} / {data.cycle.days} days
          </p>
        </div>

        <div className="flex flex-wrap items-end gap-x-8 gap-y-4 border-t border-amp-line pt-4 lg:flex-col lg:items-end lg:border-t-0 lg:pt-0">
          <div>
            <p className="font-body text-[10px] font-semibold uppercase tracking-[0.24em] text-amp-grey">
              Confidence
            </p>
            <p
              className={`mt-2 inline-flex border px-3 py-1.5 font-body text-[10px] font-semibold uppercase tracking-[0.2em] ${
                poor
                  ? "border-amp-current bg-amp-current text-amp-black"
                  : "border-amp-line bg-amp-black2 text-amp-grey"
              }`}
            >
              {data.confidence}
            </p>
          </div>

          <div>
            <p className="font-body text-[10px] font-semibold uppercase tracking-[0.24em] text-amp-grey">
              Meter readings
            </p>
            <p className="mt-2 font-body text-xs uppercase tracking-[0.14em] text-amp-white">
              {data.readingCount} this cycle
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
