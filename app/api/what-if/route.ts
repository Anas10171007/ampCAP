import {
  DEFAULT_CYCLE_START_DAY,
  isCycleOverdue,
  resolveBillingCycle,
} from "@/app/_lib/cycle";
import { forecastKwh, roundKwh } from "@/app/_lib/forecast";
import { findHouseholdForRequest } from "@/app/_lib/household";
import { prisma } from "@/app/_lib/prisma";
import type { WhatIfBaseline } from "@/app/_lib/what-if";

/**
 * Read-only baseline for the what-if sandbox. Unlike /api/dashboard, this route
 * does not create households, ensure thresholds, or run alert checks, and it
 * never writes scenario data.
 */
export async function GET() {
  const household = await findHouseholdForRequest();
  const now = new Date();
  const cycleStartDay = household?.cycleStartDay ?? DEFAULT_CYCLE_START_DAY;
  const cycle = resolveBillingCycle(now, {
    cycleStartDay,
    cycleStartDate: household?.cycleStartDate ?? null,
  });

  const appliances = household
    ? await prisma.appliance.findMany({
        where: { householdId: household.id },
        select: {
          id: true,
          name: true,
          category: true,
          wattage: true,
          hoursPerDay: true,
        },
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      })
    : [];

  const payload: WhatIfBaseline = {
    householdId: household?.id ?? null,
    cycle: {
      start: cycle.start.toISOString(),
      end: cycle.end.toISOString(),
      days: cycle.days,
      startDay: cycleStartDay,
      overdue: isCycleOverdue(now, cycle),
    },
    forecastKwh: roundKwh(forecastKwh(appliances, cycle.days), 2),
    appliances,
  };

  return Response.json(payload, {
    headers: { "Cache-Control": "no-store" },
  });
}
