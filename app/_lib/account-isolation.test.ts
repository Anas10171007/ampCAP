import { existsSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

if (!process.env.DATABASE_URL && existsSync(".env.local")) {
  process.loadEnvFile(".env.local");
}

// Route handlers normally get request cookies and headers from Next.js. These
// tests call the handlers directly, so only that request plumbing is stubbed;
// Auth.js sessions, Prisma, dashboard data, and CSV export all use the database.
const requestState = vi.hoisted(() => ({
  cookieHeader: "",
  cookies: new Map<string, string>(),
  setCalls: [] as Array<{ name: string; value: string }>,
}));

vi.mock("next/headers", () => ({
  headers: async () => {
    const headers = new Headers({
      host: "localhost:3000",
      "x-forwarded-proto": "http",
    });
    if (requestState.cookieHeader) {
      headers.set("cookie", requestState.cookieHeader);
    }
    return headers;
  },
  cookies: async () => ({
    get: (name: string) => {
      const value = requestState.cookies.get(name);
      return value === undefined ? undefined : { name, value };
    },
    set: (name: string, value: string) => {
      requestState.cookies.set(name, value);
      requestState.setCalls.push({ name, value });
    },
  }),
}));

const describeWithDatabase = process.env.DATABASE_URL
  ? describe
  : describe.skip;

const SESSION_COOKIE = "authjs.session-token";

describeWithDatabase("account household isolation", () => {
  const suffix = randomUUID();
  const trackedHouseholdIds: string[] = [];

  let prisma: typeof import("./prisma").prisma;
  let createHouseholdWithFixedThreshold: typeof import("./household-store").createHouseholdWithFixedThreshold;
  let createHouseholdUser: typeof import("./household-store").createHouseholdUser;
  let dashboardGET: typeof import("../api/dashboard/route").GET;
  let csvGET: typeof import("../api/export/csv/route").GET;
  let householdCookieName: string;

  const accountA = {
    email: `isolation-a-${suffix}@example.com`,
    name: "Isolation Account A",
    sessionToken: randomUUID(),
    secondSessionToken: randomUUID(),
    accountProviderId: `google-a-${suffix}`,
  };
  const accountB = {
    email: `isolation-b-${suffix}@example.com`,
    name: "Isolation Account B",
    sessionToken: randomUUID(),
    accountProviderId: `google-b-${suffix}`,
  };

  let householdAId = "";
  let householdBId = "";
  let anonymousHouseholdId = "";
  let userAId = "";
  let userBId = "";

  const applianceA = {
    name: `A only water heater ${suffix}`,
    wattage: 987,
    hoursPerDay: 5,
  };
  const applianceB = {
    name: `B only air conditioner ${suffix}`,
    wattage: 1234,
    hoursPerDay: 7,
  };
  const readingA = {
    value: 10101.25,
    loggedAt: new Date("2026-12-05T01:02:03.000Z"),
  };
  const readingB = {
    value: 20202.5,
    loggedAt: new Date("2026-12-06T04:05:06.000Z"),
  };
  const thresholdA = `A only threshold ${suffix}`;
  const thresholdB = `B only threshold ${suffix}`;
  const anonymousAppliance = `Anonymous only heater ${suffix}`;

  beforeAll(async () => {
    const [
      prismaModule,
      householdStore,
      householdCookie,
      dashboardRoute,
      csvRoute,
    ] = await Promise.all([
      import("./prisma"),
      import("./household-store"),
      import("./household-cookie"),
      import("../api/dashboard/route"),
      import("../api/export/csv/route"),
    ]);

    prisma = prismaModule.prisma;
    createHouseholdWithFixedThreshold =
      householdStore.createHouseholdWithFixedThreshold;
    createHouseholdUser = householdStore.createHouseholdUser;
    dashboardGET = dashboardRoute.GET;
    csvGET = csvRoute.GET;
    householdCookieName = householdCookie.HOUSEHOLD_COOKIE;

    const householdA = await createHouseholdWithFixedThreshold();
    householdAId = householdA.id;
    trackedHouseholdIds.push(householdAId);

    const userA = await createHouseholdUser({
      user: { name: accountA.name, email: accountA.email },
      householdCookie: householdAId,
    });
    userAId = userA.id;

    // Account B signs in on the same browser with A's now-owned household
    // cookie. It must get a fresh household rather than reusing A's.
    const userB = await createHouseholdUser({
      user: { name: accountB.name, email: accountB.email },
      householdCookie: householdAId,
    });
    userBId = userB.id;
    const userBRecord = await prisma.user.findUniqueOrThrow({
      where: { id: userBId },
      select: { householdId: true },
    });
    householdBId = userBRecord.householdId;
    trackedHouseholdIds.push(householdBId);

    const anonymousHousehold = await createHouseholdWithFixedThreshold();
    anonymousHouseholdId = anonymousHousehold.id;
    trackedHouseholdIds.push(anonymousHouseholdId);

    await Promise.all([
      prisma.account.create({
        data: {
          userId: userAId,
          type: "oidc",
          provider: "google",
          providerAccountId: accountA.accountProviderId,
        },
      }),
      prisma.account.create({
        data: {
          userId: userBId,
          type: "oidc",
          provider: "google",
          providerAccountId: accountB.accountProviderId,
        },
      }),
      prisma.session.create({
        data: {
          sessionToken: accountA.sessionToken,
          userId: userAId,
          expires: new Date(Date.now() + 60 * 60 * 1000),
        },
      }),
      prisma.session.create({
        data: {
          sessionToken: accountA.secondSessionToken,
          userId: userAId,
          expires: new Date(Date.now() + 60 * 60 * 1000),
        },
      }),
      prisma.session.create({
        data: {
          sessionToken: accountB.sessionToken,
          userId: userBId,
          expires: new Date(Date.now() + 60 * 60 * 1000),
        },
      }),
      prisma.appliance.create({
        data: { householdId: householdAId, ...applianceA },
      }),
      prisma.appliance.create({
        data: { householdId: householdBId, ...applianceB },
      }),
      prisma.appliance.create({
        data: {
          householdId: anonymousHouseholdId,
          name: anonymousAppliance,
          wattage: 500,
          hoursPerDay: 4,
        },
      }),
      prisma.meterReading.create({
        data: { householdId: householdAId, ...readingA },
      }),
      prisma.meterReading.create({
        data: { householdId: householdBId, ...readingB },
      }),
      prisma.threshold.create({
        data: {
          householdId: householdAId,
          label: thresholdA,
          unitValue: 111,
        },
      }),
      prisma.threshold.create({
        data: {
          householdId: householdBId,
          label: thresholdB,
          unitValue: 222,
        },
      }),
    ]);
  });

  afterAll(async () => {
    if (!prisma) return;
    if (trackedHouseholdIds.length > 0) {
      await prisma.household.deleteMany({
        where: { id: { in: trackedHouseholdIds } },
      });
    }
    await prisma.$disconnect();
  });

  function setRequest({
    sessionToken,
    householdCookie,
  }: {
    sessionToken?: string;
    householdCookie?: string;
  }) {
    const cookies = [
      sessionToken ? `${SESSION_COOKIE}=${sessionToken}` : null,
      householdCookie
        ? `${householdCookieName}=${householdCookie}`
        : null,
    ].filter(Boolean);
    requestState.cookieHeader = cookies.join("; ");
    requestState.cookies.clear();
    requestState.setCalls.length = 0;
    if (householdCookie) {
      requestState.cookies.set(householdCookieName, householdCookie);
    }
  }

  it("attaches an anonymous household once and gives another account its own household", async () => {
    const [userA, userB, householdA, householdB] = await Promise.all([
      prisma.user.findUniqueOrThrow({
        where: { id: userAId },
        select: { householdId: true, household: { select: { id: true } } },
      }),
      prisma.user.findUniqueOrThrow({
        where: { id: userBId },
        select: { householdId: true, household: { select: { id: true } } },
      }),
      prisma.household.findUniqueOrThrow({
        where: { id: householdAId },
        select: {
          id: true,
          user: { select: { id: true } },
          thresholds: { where: { isFixed: true }, select: { unitValue: true } },
        },
      }),
      prisma.household.findUniqueOrThrow({
        where: { id: householdBId },
        select: {
          id: true,
          user: { select: { id: true } },
          thresholds: { where: { isFixed: true }, select: { unitValue: true } },
        },
      }),
    ]);

    expect(userA.householdId).toBe(householdAId);
    expect(userA.household.id).toBe(householdAId);
    expect(householdA.user?.id).toBe(userAId);
    expect(householdA.thresholds).toEqual([{ unitValue: 200 }]);

    expect(userB.householdId).not.toBe(householdAId);
    expect(userB.householdId).toBe(householdBId);
    expect(householdB.user?.id).toBe(userBId);
    expect(householdB.thresholds).toEqual([{ unitValue: 200 }]);

    const ownersOfA = await prisma.user.count({
      where: { householdId: householdAId },
    });
    const ownersOfB = await prisma.user.count({
      where: { householdId: householdBId },
    });
    expect(ownersOfA).toBe(1);
    expect(ownersOfB).toBe(1);
  });

  it("keeps dashboard and CSV data isolated between two Auth.js sessions", async () => {
    setRequest({ sessionToken: accountA.sessionToken });
    const dashboardResponseA = await dashboardGET();
    expect(dashboardResponseA.status).toBe(200);
    const dashboardA = await dashboardResponseA.json();
    const dashboardTextA = JSON.stringify(dashboardA);

    setRequest({ sessionToken: accountB.sessionToken });
    const dashboardResponseB = await dashboardGET();
    expect(dashboardResponseB.status).toBe(200);
    const dashboardB = await dashboardResponseB.json();
    const dashboardTextB = JSON.stringify(dashboardB);

    expect(dashboardA.householdId).toBe(householdAId);
    expect(dashboardA.account).toEqual({
      name: accountA.name,
      email: accountA.email,
    });
    expect(dashboardTextA).toContain(applianceA.name);
    expect(dashboardTextA).toContain(thresholdA);
    expect(dashboardTextA).toContain(String(readingA.value));
    expect(dashboardTextA).not.toContain(applianceB.name);
    expect(dashboardTextA).not.toContain(thresholdB);
    expect(dashboardTextA).not.toContain(String(readingB.value));
    expect(dashboardTextA).not.toContain(accountB.email);

    expect(dashboardB.householdId).toBe(householdBId);
    expect(dashboardB.account).toEqual({
      name: accountB.name,
      email: accountB.email,
    });
    expect(dashboardTextB).toContain(applianceB.name);
    expect(dashboardTextB).toContain(thresholdB);
    expect(dashboardTextB).toContain(String(readingB.value));
    expect(dashboardTextB).not.toContain(applianceA.name);
    expect(dashboardTextB).not.toContain(thresholdA);
    expect(dashboardTextB).not.toContain(String(readingA.value));
    expect(dashboardTextB).not.toContain(accountA.email);

    setRequest({ sessionToken: accountA.sessionToken });
    const csvResponseA = await csvGET();
    expect(csvResponseA.status).toBe(200);
    const csvA = await csvResponseA.text();

    setRequest({ sessionToken: accountB.sessionToken });
    const csvResponseB = await csvGET();
    expect(csvResponseB.status).toBe(200);
    const csvB = await csvResponseB.text();

    expect(csvA).toContain(readingA.loggedAt.toISOString());
    expect(csvA).toContain(String(readingA.value));
    expect(csvA).not.toContain(readingB.loggedAt.toISOString());
    expect(csvA).not.toContain(String(readingB.value));

    expect(csvB).toContain(readingB.loggedAt.toISOString());
    expect(csvB).toContain(String(readingB.value));
    expect(csvB).not.toContain(readingA.loggedAt.toISOString());
    expect(csvB).not.toContain(String(readingA.value));

    // A later sign-in creates another session for the same user; it must
    // resolve the same household and data.
    setRequest({ sessionToken: accountA.secondSessionToken });
    const laterResponse = await dashboardGET();
    expect(laterResponse.status).toBe(200);
    const laterDashboard = await laterResponse.json();
    expect(laterDashboard.householdId).toBe(householdAId);
    expect(laterDashboard.account).toEqual({
      name: accountA.name,
      email: accountA.email,
    });
    expect(JSON.stringify(laterDashboard)).toContain(applianceA.name);
  });

  it("keeps anonymous cookies working but cannot reach an account-owned household", async () => {
    setRequest({ householdCookie: anonymousHouseholdId });
    const anonymousResponse = await dashboardGET();
    expect(anonymousResponse.status).toBe(200);
    const anonymousDashboard = await anonymousResponse.json();
    expect(anonymousDashboard.householdId).toBe(anonymousHouseholdId);
    expect(anonymousDashboard.account).toBeNull();
    expect(JSON.stringify(anonymousDashboard)).toContain(anonymousAppliance);
    expect(requestState.setCalls).toHaveLength(0);

    setRequest({ householdCookie: householdAId });
    const blockedResponse = await dashboardGET();
    expect(blockedResponse.status).toBe(200);
    const blockedDashboard = await blockedResponse.json();
    expect(blockedDashboard.householdId).not.toBe(householdAId);
    expect(blockedDashboard.account).toBeNull();
    expect(JSON.stringify(blockedDashboard)).not.toContain(applianceA.name);
    expect(JSON.stringify(blockedDashboard)).not.toContain(readingA.value);
    trackedHouseholdIds.push(blockedDashboard.householdId);

    expect(requestState.setCalls).toHaveLength(1);
    expect(requestState.setCalls[0].name).toBe(householdCookieName);
    expect(requestState.setCalls[0].value).toBe(blockedDashboard.householdId);
  });
});
