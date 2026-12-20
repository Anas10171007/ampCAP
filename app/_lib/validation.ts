import { parsePktDateInput, pktStartOfDay } from "./cycle";
import { formatCycleDate } from "./format";

export type Result<T> =
  | { ok: true; value: T }
  | { ok: false; error: string };

function ok<T>(value: T): Result<T> {
  return { ok: true, value };
}

function fail(error: string): Result<never> {
  return { ok: false, error };
}

const NAME_MAX_LENGTH = 80;
const CATEGORY_MAX_LENGTH = 60;
const LABEL_MAX_LENGTH = 80;
const MAX_WATTAGE = 100_000;
const MAX_HOURS_PER_DAY = 24;
const MAX_UNIT_VALUE = 1_000_000;
const MAX_METER_VALUE = 10_000_000;
const METER_ID_MAX_LENGTH = 60;

export async function readJsonObject(
  request: Request,
): Promise<Result<Record<string, unknown>>> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return fail("Request body must be valid JSON.");
  }
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return fail("Request body must be a JSON object.");
  }
  return ok(body as Record<string, unknown>);
}

function parseText(
  value: unknown,
  field: string,
  maxLength: number,
): Result<string> {
  if (typeof value !== "string") return fail(`${field} must be a string.`);
  const trimmed = value.trim();
  if (trimmed.length === 0) return fail(`${field} is required.`);
  if (trimmed.length > maxLength) {
    return fail(`${field} must be at most ${maxLength} characters.`);
  }
  return ok(trimmed);
}

function parseOptionalCategory(value: unknown): Result<string | null> {
  if (value === undefined || value === null) return ok(null);
  if (typeof value !== "string") {
    return fail("category must be a string or null.");
  }
  const trimmed = value.trim();
  if (trimmed.length > CATEGORY_MAX_LENGTH) {
    return fail(`category must be at most ${CATEGORY_MAX_LENGTH} characters.`);
  }
  return ok(trimmed.length === 0 ? null : trimmed);
}

function parseWattage(value: unknown): Result<number> {
  if (typeof value !== "number" || !Number.isInteger(value)) {
    return fail("wattage must be an integer number of watts.");
  }
  if (value < 1 || value > MAX_WATTAGE) {
    return fail(`wattage must be between 1 and ${MAX_WATTAGE}.`);
  }
  return ok(value);
}

function parseHoursPerDay(value: unknown): Result<number> {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return fail("hoursPerDay must be a number.");
  }
  if (value <= 0 || value > MAX_HOURS_PER_DAY) {
    return fail(
      `hoursPerDay must be greater than 0 and at most ${MAX_HOURS_PER_DAY}.`,
    );
  }
  return ok(value);
}

function parseUnitValue(value: unknown): Result<number> {
  if (typeof value !== "number" || !Number.isInteger(value)) {
    return fail("unitValue must be an integer number of units (kWh).");
  }
  if (value < 1 || value > MAX_UNIT_VALUE) {
    return fail(`unitValue must be between 1 and ${MAX_UNIT_VALUE}.`);
  }
  return ok(value);
}

export type ApplianceCreate = {
  name: string;
  category: string | null;
  wattage: number;
  hoursPerDay: number;
};

export type ApplianceUpdate = Partial<ApplianceCreate>;

export function parseApplianceCreate(
  body: Record<string, unknown>,
): Result<ApplianceCreate> {
  const name = parseText(body.name, "name", NAME_MAX_LENGTH);
  if (!name.ok) return name;
  const category = parseOptionalCategory(body.category);
  if (!category.ok) return category;
  const wattage = parseWattage(body.wattage);
  if (!wattage.ok) return wattage;
  const hoursPerDay = parseHoursPerDay(body.hoursPerDay);
  if (!hoursPerDay.ok) return hoursPerDay;

  return ok({
    name: name.value,
    category: category.value,
    wattage: wattage.value,
    hoursPerDay: hoursPerDay.value,
  });
}

export function parseApplianceUpdate(
  body: Record<string, unknown>,
): Result<ApplianceUpdate> {
  const update: ApplianceUpdate = {};

  if (body.name !== undefined) {
    const name = parseText(body.name, "name", NAME_MAX_LENGTH);
    if (!name.ok) return name;
    update.name = name.value;
  }
  if (body.category !== undefined) {
    const category = parseOptionalCategory(body.category);
    if (!category.ok) return category;
    update.category = category.value;
  }
  if (body.wattage !== undefined) {
    const wattage = parseWattage(body.wattage);
    if (!wattage.ok) return wattage;
    update.wattage = wattage.value;
  }
  if (body.hoursPerDay !== undefined) {
    const hoursPerDay = parseHoursPerDay(body.hoursPerDay);
    if (!hoursPerDay.ok) return hoursPerDay;
    update.hoursPerDay = hoursPerDay.value;
  }

  if (Object.keys(update).length === 0) {
    return fail(
      "Provide at least one of name, category, wattage, or hoursPerDay.",
    );
  }
  return ok(update);
}

export type MeterReadingCreate = {
  value: number;
  loggedAt?: Date;
};

export function parseMeterReadingCreate(
  body: Record<string, unknown>,
): Result<MeterReadingCreate> {
  if (typeof body.value !== "number" || !Number.isFinite(body.value)) {
    return fail("value must be a number.");
  }
  if (body.value < 0 || body.value > MAX_METER_VALUE) {
    return fail(`value must be between 0 and ${MAX_METER_VALUE}.`);
  }

  const reading: MeterReadingCreate = { value: body.value };

  if (body.loggedAt !== undefined) {
    if (typeof body.loggedAt !== "string" && typeof body.loggedAt !== "number") {
      return fail("loggedAt must be an ISO date string.");
    }
    const loggedAt = new Date(body.loggedAt);
    if (Number.isNaN(loggedAt.getTime())) {
      return fail("loggedAt must be a valid ISO date string.");
    }
    reading.loggedAt = loggedAt;
  }

  return ok(reading);
}

function parseOptionalMeterText(
  value: unknown,
  field: string,
  maxLength: number,
): Result<string | null> {
  if (value === undefined || value === null) return ok(null);
  if (typeof value !== "string") return fail(`${field} must be a string.`);
  const trimmed = value.trim();
  if (trimmed.length === 0) return ok(null);
  if (trimmed.length > maxLength) {
    return fail(`${field} must be at most ${maxLength} characters.`);
  }
  return ok(trimmed);
}

export type NewCycleInput = {
  cycleStartDate: Date;
  cycleStartReading: number;
  meterId: string | null;
  meterOwnerName: string | null;
};

export function parseNewCycle(
  body: Record<string, unknown>,
  activeCycle: { start: Date; end: Date },
  now: Date = new Date(),
): Result<NewCycleInput> {
  const rawDate = body.cycleStartDate;
  if (typeof rawDate !== "string" || rawDate.trim().length === 0) {
    return fail("Enter a valid cycle start date.");
  }

  const cycleStartDate = parsePktDateInput(rawDate.trim());
  if (!cycleStartDate) {
    return fail("Enter a valid cycle start date.");
  }
  if (cycleStartDate.getTime() > pktStartOfDay(now).getTime()) {
    return fail("Cycle start date cannot be in the future.");
  }
  if (
    cycleStartDate.getTime() >= activeCycle.start.getTime() &&
    cycleStartDate.getTime() < activeCycle.end.getTime()
  ) {
    const lastDay = new Date(activeCycle.end.getTime() - 1);
    return fail(
      `Cycle start date cannot fall within the current cycle (${formatCycleDate(activeCycle.start)} — ${formatCycleDate(lastDay)}).`,
    );
  }

  const reading = body.cycleStartReading;
  if (typeof reading !== "number" || !Number.isFinite(reading)) {
    return fail("Enter a starting meter reading.");
  }
  if (reading < 0) {
    return fail("Starting meter reading must be zero or greater.");
  }
  if (reading > MAX_METER_VALUE) {
    return fail(`Starting meter reading must be at most ${MAX_METER_VALUE}.`);
  }

  const meterId = parseOptionalMeterText(
    body.meterId,
    "Meter ID",
    METER_ID_MAX_LENGTH,
  );
  if (!meterId.ok) return meterId;

  const meterOwnerName = parseOptionalMeterText(
    body.meterOwnerName,
    "Meter owner name",
    NAME_MAX_LENGTH,
  );
  if (!meterOwnerName.ok) return meterOwnerName;

  return ok({
    cycleStartDate,
    cycleStartReading: reading,
    meterId: meterId.value,
    meterOwnerName: meterOwnerName.value,
  });
}

export type ThresholdCreate = {
  label: string;
  unitValue: number;
};

export type ThresholdUpdate = Partial<ThresholdCreate>;

function rejectClientFixedFlag(body: Record<string, unknown>): Result<never> | null {
  if ("isFixed" in body) {
    return fail("isFixed is assigned by the server and cannot be set by clients.");
  }
  return null;
}

export function parseThresholdCreate(
  body: Record<string, unknown>,
): Result<ThresholdCreate> {
  const fixedRejection = rejectClientFixedFlag(body);
  if (fixedRejection) return fixedRejection;

  const label = parseText(body.label, "label", LABEL_MAX_LENGTH);
  if (!label.ok) return label;
  const unitValue = parseUnitValue(body.unitValue);
  if (!unitValue.ok) return unitValue;

  return ok({ label: label.value, unitValue: unitValue.value });
}

export function parseThresholdUpdate(
  body: Record<string, unknown>,
): Result<ThresholdUpdate> {
  const fixedRejection = rejectClientFixedFlag(body);
  if (fixedRejection) return fixedRejection;

  const update: ThresholdUpdate = {};

  if (body.label !== undefined) {
    const label = parseText(body.label, "label", LABEL_MAX_LENGTH);
    if (!label.ok) return label;
    update.label = label.value;
  }
  if (body.unitValue !== undefined) {
    const unitValue = parseUnitValue(body.unitValue);
    if (!unitValue.ok) return unitValue;
    update.unitValue = unitValue.value;
  }

  if (Object.keys(update).length === 0) {
    return fail("Provide at least one of label or unitValue.");
  }
  return ok(update);
}

const MAX_PUSH_ENDPOINT_LENGTH = 4096;
const MAX_PUSH_KEY_LENGTH = 512;

function parsePushEndpointValue(value: unknown): Result<string> {
  if (typeof value !== "string") return fail("endpoint must be a string.");
  const trimmed = value.trim();
  if (trimmed.length === 0) return fail("endpoint is required.");
  if (trimmed.length > MAX_PUSH_ENDPOINT_LENGTH) {
    return fail(
      `endpoint must be at most ${MAX_PUSH_ENDPOINT_LENGTH} characters.`,
    );
  }

  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    return fail("endpoint must be a valid URL.");
  }
  if (url.protocol !== "https:") {
    return fail("endpoint must use HTTPS.");
  }
  return ok(trimmed);
}

function parsePushKey(value: unknown, field: string): Result<string> {
  if (typeof value !== "string") return fail(`${field} must be a string.`);
  const trimmed = value.trim();
  if (trimmed.length === 0) return fail(`${field} is required.`);
  if (trimmed.length > MAX_PUSH_KEY_LENGTH) {
    return fail(`${field} must be at most ${MAX_PUSH_KEY_LENGTH} characters.`);
  }
  if (/\s/.test(trimmed)) {
    return fail(`${field} must not contain whitespace.`);
  }
  return ok(trimmed);
}

export type PushSubscriptionCreate = {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
};

export function parsePushSubscription(
  body: Record<string, unknown>,
): Result<PushSubscriptionCreate> {
  const endpoint = parsePushEndpointValue(body.endpoint);
  if (!endpoint.ok) return endpoint;

  const keys = body.keys;
  if (typeof keys !== "object" || keys === null || Array.isArray(keys)) {
    return fail("keys must be an object.");
  }
  const keyRecord = keys as Record<string, unknown>;
  const p256dh = parsePushKey(keyRecord.p256dh, "keys.p256dh");
  if (!p256dh.ok) return p256dh;
  const auth = parsePushKey(keyRecord.auth, "keys.auth");
  if (!auth.ok) return auth;

  return ok({
    endpoint: endpoint.value,
    keys: { p256dh: p256dh.value, auth: auth.value },
  });
}

export function parsePushSubscriptionDelete(
  body: Record<string, unknown>,
): Result<{ endpoint: string }> {
  const endpoint = parsePushEndpointValue(body.endpoint);
  if (!endpoint.ok) return endpoint;
  return ok({ endpoint: endpoint.value });
}
