export type ConfidenceLevel = "poor" | "good";

/**
 * Locked rule: confidence is driven solely by how many meter readings were
 * logged in the current billing cycle. 0-1 readings -> "poor", 2+ -> "good".
 * Appliance data and forecast values never influence this.
 */
export const READINGS_FOR_GOOD_CONFIDENCE = 2;

export function confidenceLevel(readingCount: number): ConfidenceLevel {
  if (!Number.isInteger(readingCount) || readingCount < 0) {
    throw new RangeError("readingCount must be a non-negative integer");
  }
  return readingCount >= READINGS_FOR_GOOD_CONFIDENCE ? "good" : "poor";
}
