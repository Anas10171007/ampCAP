/**
 * Billing-cycle boundary logic.
 *
 * Assumption: billing cycles are anchored to Pakistan local time
 * (Asia/Karachi, fixed UTC+5, no DST). A cycle starts at 00:00 PKT on
 * `cycleStartDay` of one month and ends at 00:00 PKT on `cycleStartDay` of
 * the next month (end is exclusive). With the default start day of 1, a
 * billing cycle is simply a calendar month in PKT.
 */

export const PKT_OFFSET_MS = 5 * 60 * 60 * 1000;
export const DAY_MS = 24 * 60 * 60 * 1000;

export const DEFAULT_CYCLE_START_DAY = 1;
export const MIN_CYCLE_START_DAY = 1;
export const MAX_CYCLE_START_DAY = 28;

export type BillingCycle = {
  /** Inclusive start instant, 00:00 PKT on the cycle's start day. */
  start: Date;
  /** Exclusive end instant, 00:00 PKT on the next cycle's start day. */
  end: Date;
  /** PKT calendar days between start and end (28-31). */
  days: number;
};

/** 00:00 PKT on the given PKT calendar date, expressed as a UTC instant. */
function pktMidnight(year: number, monthIndex: number, day: number): Date {
  return new Date(Date.UTC(year, monthIndex, day) - PKT_OFFSET_MS);
}

/** Pakistan-time calendar date parts for a UTC instant. */
function pktCalendarDate(instant: Date): {
  year: number;
  monthIndex: number;
  day: number;
} {
  const shifted = new Date(instant.getTime() + PKT_OFFSET_MS);
  return {
    year: shifted.getUTCFullYear(),
    monthIndex: shifted.getUTCMonth(),
    day: shifted.getUTCDate(),
  };
}

export function getBillingCycle(
  now: Date,
  cycleStartDay: number = DEFAULT_CYCLE_START_DAY,
): BillingCycle {  if (Number.isNaN(now.getTime())) {
    throw new RangeError("now must be a valid Date");
  }
  if (!Number.isFinite(cycleStartDay)) {
    throw new RangeError("cycleStartDay must be a finite number");
  }

  const startDay = Math.min(
    Math.max(Math.trunc(cycleStartDay), MIN_CYCLE_START_DAY),
    MAX_CYCLE_START_DAY,
  );

  const { year, monthIndex } = pktCalendarDate(now);

  // Start from the 00:00 PKT boundary in the current PKT month; if `now` is
  // still before that boundary, the active cycle began in the previous month.
  const thisMonthStart = pktMidnight(year, monthIndex, startDay);
  const startMonthIndex =
    now.getTime() < thisMonthStart.getTime() ? monthIndex - 1 : monthIndex;

  const start = pktMidnight(year, startMonthIndex, startDay);
  const end = pktMidnight(year, startMonthIndex + 1, startDay);
  const days = Math.round((end.getTime() - start.getTime()) / DAY_MS);

  return { start, end, days };
}

/**
 * Current day number of the billing cycle, starting at 1 on the cycle's first
 * day and ending at `cycle.days`. The value is clamped so a caller using a
 * stale cycle cannot produce an out-of-range day.
 */
export function getDayOfCycle(now: Date, cycle: BillingCycle): number {
  if (Number.isNaN(now.getTime())) {
    throw new RangeError("now must be a valid Date");
  }

  const elapsedDays = Math.floor(
    (now.getTime() - cycle.start.getTime()) / DAY_MS,
  );
  const day = elapsedDays + 1;
  return Math.min(Math.max(day, 1), cycle.days);
}
