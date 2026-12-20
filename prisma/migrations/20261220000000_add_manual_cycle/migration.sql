-- AlterTable
ALTER TABLE "Household" ADD COLUMN "cycleStartDate" TIMESTAMP(3),
ADD COLUMN "meterId" TEXT,
ADD COLUMN "meterOwnerName" TEXT;

-- AlterTable
ALTER TABLE "MeterReading" ADD COLUMN "isCycleStart" BOOLEAN NOT NULL DEFAULT false;
