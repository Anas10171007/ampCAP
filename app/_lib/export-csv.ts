import {
  DAY_MS,
  getBillingCycle,
  getManualBillingCycle,
  PKT_OFFSET_MS,
  type BillingCycle,
} from "./cycle";
import { forecastKwh, roundKwh } from "./forecast";

export type CsvAppliance = {
  wattage: number;
  hoursPerDay: number;
};

export type CsvMeterReading = {
  value: number;
  loggedAt: Date;
};

export const CSV_HEADERS = [
  "cycle_start_date",
  "cycle_end_date",
  "reading_logged_at_utc",
  "reading_kwh",
  "cycle_reading_count",
  "forecast_kwh",
  "forecast_basis",
] as const;

export const FORECAST_BASIS =
  "Current appliance list applied to this cycle (not a historical snapshot)";

function formatPktDate(date: Date): string {
  const shifted = new Date(date.getTime() + PKT_OFFSET_MS);
  const year = shifted.getUTCFullYear();
  const month = String(shifted.getUTCMonth() + 1).padStart(2, "0");
  const day = String(shifted.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function escapeCsvCell(value: string | number): string {
  const text = String(value);
  if (/[",\r\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

/**
 * The active manual window owns readings in [start, end). Earlier readings keep
 * the automatic calendar grouping, clipped at the manual start, and readings
 * after the manual end use the next automatic window clipped at the manual end
 * so no row claims a timestamp outside its printed cycle range.
 */
function cycleForReading(
  loggedAt: Date,
  cycleStartDay: number,
  manualCycle: BillingCycle | null,
): BillingCycle {
  if (!manualCycle) return getBillingCycle(loggedAt, cycleStartDay);

  const loggedAtMs = loggedAt.getTime();
  if (
    loggedAtMs >= manualCycle.start.getTime() &&
    loggedAtMs < manualCycle.end.getTime()
  ) {
    return manualCycle;
  }

  const automatic = getBillingCycle(loggedAt, cycleStartDay);

  if (loggedAtMs < manualCycle.start.getTime()) {
    if (automatic.end.getTime() <= manualCycle.start.getTime()) {
      return automatic;
    }

    const end = manualCycle.start;
    const days = Math.round(
      (end.getTime() - automatic.start.getTime()) / DAY_MS,
    );
    return { start: automatic.start, end, days };
  }

  if (automatic.start.getTime() >= manualCycle.end.getTime()) {
    return automatic;
  }

  const start = manualCycle.end;
  const days = Math.round((automatic.end.getTime() - start.getTime()) / DAY_MS);
  return { start, end: automatic.end, days };
}

export function buildCsvExport({
  appliances,
  readings,
  cycleStartDay,
  cycleStartDate = null,
  now = new Date(),
}: {
  appliances: readonly CsvAppliance[];
  readings: readonly CsvMeterReading[];
  cycleStartDay: number;
  cycleStartDate?: Date | null;
  now?: Date;
}): string {
  const manualCycle = cycleStartDate
    ? getManualBillingCycle(cycleStartDate)
    : null;
  const cycles = new Map<number, { cycle: BillingCycle; readings: CsvMeterReading[] }>();

  for (const reading of readings) {
    const cycle = cycleForReading(reading.loggedAt, cycleStartDay, manualCycle);
    const key = cycle.start.getTime();
    const group = cycles.get(key);
    if (group) {
      group.readings.push(reading);
    } else {
      cycles.set(key, { cycle, readings: [reading] });
    }
  }

  const currentCycle = manualCycle ?? getBillingCycle(now, cycleStartDay);
  if (!cycles.has(currentCycle.start.getTime()) && appliances.length > 0) {
    cycles.set(currentCycle.start.getTime(), {
      cycle: currentCycle,
      readings: [],
    });
  }

  const orderedCycles = [...cycles.values()].sort(
    (a, b) => a.cycle.start.getTime() - b.cycle.start.getTime(),
  );
  const rows: (string | number)[][] = [Array.from(CSV_HEADERS)];

  for (const { cycle, readings: cycleReadings } of orderedCycles) {
    const sortedReadings = [...cycleReadings].sort(
      (a, b) => a.loggedAt.getTime() - b.loggedAt.getTime(),
    );
    const cycleStart = formatPktDate(cycle.start);
    const cycleEnd = formatPktDate(new Date(cycle.end.getTime() - 1));
    const forecast = roundKwh(forecastKwh(appliances, cycle.days), 2);

    if (sortedReadings.length === 0) {
      rows.push([cycleStart, cycleEnd, "", "", 0, forecast, FORECAST_BASIS]);
      continue;
    }

    for (const reading of sortedReadings) {
      rows.push([
        cycleStart,
        cycleEnd,
        reading.loggedAt.toISOString(),
        reading.value,
        sortedReadings.length,
        forecast,
        FORECAST_BASIS,
      ]);
    }
  }

  return `${rows.map((row) => row.map(escapeCsvCell).join(",")).join("\r\n")}\r\n`;
}
