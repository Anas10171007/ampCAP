import { getHouseholdForRequest } from "@/app/_lib/household";
import { buildCsvExport } from "@/app/_lib/export-csv";
import { prisma } from "@/app/_lib/prisma";

export async function GET() {
  const household = await getHouseholdForRequest();

  const [appliances, readings] = await Promise.all([
    prisma.appliance.findMany({
      where: { householdId: household.id },
      select: { wattage: true, hoursPerDay: true },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    }),
    prisma.meterReading.findMany({
      where: { householdId: household.id },
      select: { value: true, loggedAt: true },
      orderBy: [{ loggedAt: "asc" }, { id: "asc" }],
    }),
  ]);

  const csv = buildCsvExport({
    appliances,
    readings,
    cycleStartDay: household.cycleStartDay,
    cycleStartDate: household.cycleStartDate,
  });

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="ampcap-export.csv"',
      "Cache-Control": "no-store",
    },
  });
}
