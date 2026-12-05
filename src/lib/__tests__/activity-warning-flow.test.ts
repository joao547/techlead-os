import { describe, expect, it } from "vitest";
import { shouldReturnAvailabilityWarnings } from "@/lib/activity-warning-flow";

describe("activity warning flow", () => {
  it("returns warnings when conflicts exist and user did not confirm", () => {
    expect(shouldReturnAvailabilityWarnings(true, false)).toBe(true);
  });

  it("allows save when conflicts exist but user confirmed", () => {
    expect(shouldReturnAvailabilityWarnings(true, true)).toBe(false);
  });

  it("does not return warnings when there are no conflicts", () => {
    expect(shouldReturnAvailabilityWarnings(false, false)).toBe(false);
  });
});
