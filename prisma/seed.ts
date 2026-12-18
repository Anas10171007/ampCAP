import { prisma } from "../app/_lib/prisma";
import { DEFAULT_CYCLE_START_DAY } from "../app/_lib/cycle";
import { FIXED_THRESHOLD } from "../app/_lib/household-store";

const SEED_HOUSEHOLD_ID = "default";
const SEED_FIXED_THRESHOLD_ID = "fixed-non-protected-200";

async function main() {
  await prisma.household.upsert({
    where: { id: SEED_HOUSEHOLD_ID },
    update: {},
    create: {
      id: SEED_HOUSEHOLD_ID,
      cycleStartDay: DEFAULT_CYCLE_START_DAY,
    },
  });

  await prisma.threshold.upsert({
    where: { id: SEED_FIXED_THRESHOLD_ID },
    update: { ...FIXED_THRESHOLD },
    create: {
      id: SEED_FIXED_THRESHOLD_ID,
      householdId: SEED_HOUSEHOLD_ID,
      ...FIXED_THRESHOLD,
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
