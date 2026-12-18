import {
  ensureFixedThreshold,
  getHouseholdForRequest,
} from "@/app/_lib/household";
import { prisma } from "@/app/_lib/prisma";
import {
  parseThresholdCreate,
  readJsonObject,
} from "@/app/_lib/validation";

export async function GET() {
  const household = await getHouseholdForRequest();
  await ensureFixedThreshold(household.id);

  const thresholds = await prisma.threshold.findMany({
    where: { householdId: household.id },
    orderBy: [{ isFixed: "desc" }, { unitValue: "asc" }, { createdAt: "asc" }],
  });

  return Response.json({ thresholds });
}

export async function POST(request: Request) {
  const household = await getHouseholdForRequest();

  const body = await readJsonObject(request);
  if (!body.ok) {
    return Response.json({ error: body.error }, { status: 400 });
  }

  const parsed = parseThresholdCreate(body.value);
  if (!parsed.ok) {
    return Response.json({ error: parsed.error }, { status: 400 });
  }

  const threshold = await prisma.threshold.create({
    data: {
      householdId: household.id,
      label: parsed.value.label,
      unitValue: parsed.value.unitValue,
      isFixed: false,
    },
  });

  return Response.json({ threshold }, { status: 201 });
}
