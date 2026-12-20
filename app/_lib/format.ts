import type { DashboardCycle, Threshold } from "./dashboard-types";
import { roundKwh } from "./forecast";

const KWH_FORMATTER = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const INTEGER_FORMATTER = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 0,
});

const CYCLE_DATE_FORMATTER = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  timeZone: "Asia/Karachi",
});

const READING_DATE_FORMATTER = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: "Asia/Karachi",
});

export function formatKwh(value: number): string {
  return KWH_FORMATTER.format(value);
}

export function formatInteger(value: number): string {
  return INTEGER_FORMATTER.format(value);
}

export function formatSignedKwh(value: number): string {
  return `${KWH_FORMATTER.format(Math.abs(value))} kWh`;
}

export function formatPercent(value: number): string {
  return `${value.toLocaleString("en-US", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })}%`;
}

export function formatCycleDate(date: Date): string {
  return CYCLE_DATE_FORMATTER.format(date);
}

export function formatCycleRange(cycle: DashboardCycle): string {
  const start = formatCycleDate(new Date(cycle.start));
  // `cycle.end` is the exclusive start of the next cycle (00:00 PKT), so show
  // the last calendar day included in this cycle.
  const lastDay = new Date(new Date(cycle.end).getTime() - 1);
  const end = formatCycleDate(lastDay);
  return `${start} — ${end}`.toUpperCase();
}

export function formatReadingTime(iso: string): string {
  return READING_DATE_FORMATTER.format(new Date(iso)).toUpperCase();
}

export function formatForecastDelta(
  deltaKwh: number,
  currentForecastKwh: number,
): string {
  const roundedDelta = roundKwh(deltaKwh, 2);
  const signedDelta =
    roundedDelta > 0 ? `+${formatKwh(roundedDelta)}` : formatKwh(roundedDelta);
  return `${signedDelta} kWh vs your current ${formatKwh(currentForecastKwh)} kWh projection`;
}

export function formatThresholdCountdown(
  threshold: Pick<Threshold, "label" | "proximity" | "predictedCrossingDay">,
): string {
  const crossingDay = threshold.predictedCrossingDay;
  if (crossingDay === null || !Number.isFinite(crossingDay)) {
    return "No daily use projected.";
  }
  if (threshold.proximity.exceeded) {
    return "Already over this cycle";
  }
  const days = Math.ceil(crossingDay);
  return `${days} ${days === 1 ? "day" : "days"} until ${threshold.label} at current pace`;
}
