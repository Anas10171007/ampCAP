import type { DashboardCycle } from "./dashboard-types";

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

export function formatCycleRange(cycle: DashboardCycle): string {
  const start = CYCLE_DATE_FORMATTER.format(new Date(cycle.start));
  // `cycle.end` is the exclusive start of the next cycle (00:00 PKT), so show
  // the last calendar day included in this cycle.
  const lastDay = new Date(new Date(cycle.end).getTime() - 1);
  const end = CYCLE_DATE_FORMATTER.format(lastDay);
  return `${start} — ${end}`.toUpperCase();
}

export function formatReadingTime(iso: string): string {
  return READING_DATE_FORMATTER.format(new Date(iso)).toUpperCase();
}
