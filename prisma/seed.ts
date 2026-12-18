import { prisma } from "../app/_lib/prisma";
import { DEFAULT_CYCLE_START_DAY } from "../app/_lib/cycle";
import {
  FIXED_THRESHOLD,
  FIXED_THRESHOLD_ID,
  HOUSEHOLD_ID,
} from "../app/_lib/household";

async function main() {
  await prisma.household.upsert({
    where: { id: HOUSEHOLD_ID },
    update: {},
    create: { id: HOUSEHOLD_ID, cycleStartDay: DEFAULT_CYCLE_START_DAY },
  });

  await prisma.threshold.upsert({
    where: { id: FIXED_THRESHOLD_ID },
    update: {
      label: FIXED_THRESHOLD.label,
      unitValue: FIXED_THRESHOLD.unitValue,
      isFixed: true,
    },
    create: {
      id: FIXED_THRESHOLD_ID,
      householdId: HOUSEHOLD_ID,
      label: FIXED_THRESHOLD.label,
      unitValue: FIXED_THRESHOLD.unitValue,
      isFixed: true,
    },
  });

  console.log("Seed complete: household + fixed 200-unit threshold.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
