import { describe, expect, it } from "vitest";
import {
  buildCsvExport,
  CSV_HEADERS,
  escapeCsvCell,
  FORECAST_BASIS,
} from "./export-csv";

const NOW = new Date("2026-12-18T12:00:00.000Z");
const NOV_READING = {
  value: 1100,
  loggedAt: new Date("2026-11-15T05:00:00.000Z"),
};
const DEC_READINGS = [
  { value: 1201, loggedAt: new Date("2026-12-18T05:32:17.983Z") },
  { value: 1245.5, loggedAt: new Date("2026-12-18T05:32:18.354Z") },
];
const FRIDGE = [{ wattage: 180, hoursPerDay: 24 }];

function lines(csv: string): string[] {
  return csv.split("\r\n").filter(Boolean);
}

describe("escapeCsvCell", () => {
  it("leaves plain text unchanged", () => {
    expect(escapeCsvCell("plain value")).toBe("plain value");
  });

  it("quotes commas, quotes, and line breaks", () => {
    expect(escapeCsvCell("a,b")).toBe('"a,b"');
    expect(escapeCsvCell('a"b')).toBe('"a""b"');
    expect(escapeCsvCell("a\nb")).toBe('"a\nb"');
  });
});

describe("buildCsvExport", () => {
  it("emits one row per reading across every cycle that has readings", () => {
    const csv = buildCsvExport({
      appliances: FRIDGE,
      readings: [DEC_READINGS[1], NOV_READING, DEC_READINGS[0]],
      cycleStartDay: 1,
      now: NOW,
    });
    const output = lines(csv);

    expect(output[0]).toBe(CSV_HEADERS.join(","));
    expect(output).toHaveLength(4);
    expect(output.slice(1)).toEqual([
      `2026-11-01,2026-11-30,2026-11-15T05:00:00.000Z,1100,1,129.6,${FORECAST_BASIS}`,
      `2026-12-01,2026-12-31,2026-12-18T05:32:17.983Z,1201,2,133.92,${FORECAST_BASIS}`,
      `2026-12-01,2026-12-31,2026-12-18T05:32:18.354Z,1245.5,2,133.92,${FORECAST_BASIS}`,
    ]);
    expect(csv.endsWith("\r\n")).toBe(true);
  });

  it("labels the forecast as the current appliance list rather than a snapshot", () => {
    expect(FORECAST_BASIS).toMatch(/current appliance list/i);
    expect(FORECAST_BASIS).toMatch(/not a historical snapshot/i);
    expect(CSV_HEADERS.join(",")).not.toMatch(/cost|rupee|pkr/i);
  });

  it("adds the current cycle with blank reading fields when it has appliances but no readings", () => {
    const csv = buildCsvExport({
      appliances: FRIDGE,
      readings: [NOV_READING],
      cycleStartDay: 1,
      now: NOW,
    });

    expect(lines(csv).slice(1)).toEqual([
      `2026-11-01,2026-11-30,2026-11-15T05:00:00.000Z,1100,1,129.6,${FORECAST_BASIS}`,
      `2026-12-01,2026-12-31,,,0,133.92,${FORECAST_BASIS}`,
    ]);
  });

  it("does not invent historical cycles without readings or an empty row for an empty household", () => {
    const empty = buildCsvExport({
      appliances: [],
      readings: [],
      cycleStartDay: 1,
      now: NOW,
    });
    expect(lines(empty)).toEqual([CSV_HEADERS.join(",")]);

    const onlyCurrentReading = buildCsvExport({
      appliances: [],
      readings: [DEC_READINGS[0]],
      cycleStartDay: 1,
      now: NOW,
    });
    expect(lines(onlyCurrentReading).slice(1)).toEqual([
      `2026-12-01,2026-12-31,2026-12-18T05:32:17.983Z,1201,1,0,${FORECAST_BASIS}`,
    ]);
  });

  it("respects a custom cycle start day", () => {
    const csv = buildCsvExport({
      appliances: [],
      readings: [
        {
          value: 50,
          loggedAt: new Date("2026-12-10T12:00:00.000Z"),
        },
      ],
      cycleStartDay: 15,
      now: NOW,
    });

    expect(lines(csv)[1]).toBe(
      `2026-11-15,2026-12-14,2026-12-10T12:00:00.000Z,50,1,0,${FORECAST_BASIS}`,
    );
  });
});

describe("buildCsvExport — manual cycle", () => {
  // 5 Dec 2026 00:00 PKT.
  const MANUAL_START = new Date("2026-12-04T19:00:00.000Z");

  it("uses the manual window for readings at or after the started cycle", () => {
    const csv = buildCsvExport({
      appliances: FRIDGE,
      readings: [
        { value: 1200, loggedAt: MANUAL_START },
        { value: 1250, loggedAt: new Date("2026-12-18T05:32:18.354Z") },
      ],
      cycleStartDay: 1,
      cycleStartDate: MANUAL_START,
      now: NOW,
    });

    expect(lines(csv).slice(1)).toEqual([
      `2026-12-05,2027-01-04,2026-12-04T19:00:00.000Z,1200,2,133.92,${FORECAST_BASIS}`,
      `2026-12-05,2027-01-04,2026-12-18T05:32:18.354Z,1250,2,133.92,${FORECAST_BASIS}`,
    ]);
  });

  it("keeps earlier readings on automatic cycles clipped at the manual start", () => {
    const csv = buildCsvExport({
      appliances: FRIDGE,
      readings: [
        NOV_READING,
        { value: 1150, loggedAt: new Date("2026-12-03T12:00:00.000Z") },
        { value: 1200, loggedAt: MANUAL_START },
      ],
      cycleStartDay: 1,
      cycleStartDate: MANUAL_START,
      now: NOW,
    });

    expect(lines(csv).slice(1)).toEqual([
      `2026-11-01,2026-11-30,2026-11-15T05:00:00.000Z,1100,1,129.6,${FORECAST_BASIS}`,
      `2026-12-01,2026-12-04,2026-12-03T12:00:00.000Z,1150,1,17.28,${FORECAST_BASIS}`,
      `2026-12-05,2027-01-04,2026-12-04T19:00:00.000Z,1200,1,133.92,${FORECAST_BASIS}`,
    ]);
  });

  it("keeps late readings out of an overdue manual window and clips the next automatic cycle", () => {
    const csv = buildCsvExport({
      appliances: FRIDGE,
      readings: [
        { value: 1250, loggedAt: new Date("2027-01-10T12:00:00.000Z") },
      ],
      cycleStartDay: 1,
      cycleStartDate: MANUAL_START,
      now: new Date("2027-01-12T06:00:00.000Z"),
    });

    expect(lines(csv).slice(1)).toEqual([
      `2026-12-05,2027-01-04,,,0,133.92,${FORECAST_BASIS}`,
      `2027-01-05,2027-01-31,2027-01-10T12:00:00.000Z,1250,1,116.64,${FORECAST_BASIS}`,
    ]);
  });

  it("keeps readings at the manual end out of the manual window", () => {
    const manualEnd = new Date("2027-01-04T19:00:00.000Z");
    const csv = buildCsvExport({
      appliances: FRIDGE,
      readings: [{ value: 1250, loggedAt: manualEnd }],
      cycleStartDay: 1,
      cycleStartDate: MANUAL_START,
      now: new Date("2027-01-12T06:00:00.000Z"),
    });

    expect(lines(csv).slice(1)).toEqual([
      `2026-12-05,2027-01-04,,,0,133.92,${FORECAST_BASIS}`,
      `2027-01-05,2027-01-31,2027-01-04T19:00:00.000Z,1250,1,116.64,${FORECAST_BASIS}`,
    ]);
  });

  it("adds an empty manual current-cycle row when it has appliances but no readings", () => {
    const csv = buildCsvExport({
      appliances: FRIDGE,
      readings: [],
      cycleStartDay: 1,
      cycleStartDate: MANUAL_START,
      now: NOW,
    });

    expect(lines(csv).slice(1)).toEqual([
      `2026-12-05,2027-01-04,,,0,133.92,${FORECAST_BASIS}`,
    ]);
  });
});
