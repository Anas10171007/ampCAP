export type DashboardCycle = {
  start: string;
  end: string;
  days: number;
  startDay: number;
  overdue: boolean;
};

export type Appliance = {
  id: string;
  householdId: string;
  name: string;
  category: string | null;
  wattage: number;
  hoursPerDay: number;
  createdAt: string;
};

export type MeterReading = {
  id: string;
  householdId: string;
  value: number;
  loggedAt: string;
};

export type ThresholdProximity = {
  remainingKwh: number;
  percentOfThreshold: number;
  exceeded: boolean;
};

export type Threshold = {
  id: string;
  householdId: string;
  label: string;
  unitValue: number;
  isFixed: boolean;
  createdAt: string;
  proximity: ThresholdProximity;
  predictedCrossingDay: number | null;
};

export type Account = {
  name: string | null;
  email: string;
};

export type DashboardData = {
  householdId: string;
  account: Account | null;
  cycle: DashboardCycle;
  forecastKwh: number;
  confidence: "poor" | "good";
  readingCount: number;
  appliances: Appliance[];
  meterReadings: MeterReading[];
  thresholds: Threshold[];
};

export type AppliancePayload = {
  name: string;
  category: string | null;
  wattage: number;
  hoursPerDay: number;
};

export type ThresholdPayload = {
  label: string;
  unitValue: number;
};
