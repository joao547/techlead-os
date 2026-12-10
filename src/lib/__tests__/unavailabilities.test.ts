import { describe, expect, it } from "vitest";
import {
  formatUnavailabilityType,
  parseUnavailabilityInput,
  toDateOnlyUtc,
} from "@/lib/unavailabilities";

const valid = {
  teamMemberId: "11111111-1111-4111-8111-111111111111",
  type: "VACATION" as const,
  startDate: "2026-12-10",
  endDate: "2026-12-15",
  note: "  Férias   coletivas  ",
};

describe("unavailability validation", () => {
  it("parses valid input and normalizes note", () => {
    const parsed = parseUnavailabilityInput(valid);
    expect(parsed.note).toBe("Férias coletivas");
    expect(parsed.type).toBe("VACATION");
    expect(parsed.hoursDeducted).toBeNull();
  });

  it("accepts day off type", () => {
    const parsed = parseUnavailabilityInput({ ...valid, type: "DAY_OFF" });
    expect(parsed.type).toBe("DAY_OFF");
  });

  it("rejects invalid date range (end before start)", () => {
    expect(() => parseUnavailabilityInput({ ...valid, startDate: "2026-12-16", endDate: "2026-12-15" })).toThrow();
  });

  it("rejects invalid date format", () => {
    expect(() => parseUnavailabilityInput({ ...valid, startDate: "10/12/2026" })).toThrow();
  });

  it("rejects invalid member id", () => {
    expect(() => parseUnavailabilityInput({ ...valid, teamMemberId: "abc" })).toThrow();
  });

  it("parses hours to deduct and accepts decimal/comma", () => {
    expect(parseUnavailabilityInput({ ...valid, hoursDeducted: "8" }).hoursDeducted).toBe(8);
    expect(parseUnavailabilityInput({ ...valid, hoursDeducted: "1,5" }).hoursDeducted).toBe(1.5);
    expect(parseUnavailabilityInput({ ...valid, hoursDeducted: "" }).hoursDeducted).toBeNull();
  });

  it("rejects invalid hours to deduct", () => {
    expect(() => parseUnavailabilityInput({ ...valid, hoursDeducted: "0" })).toThrow();
    expect(() => parseUnavailabilityInput({ ...valid, hoursDeducted: "-1" })).toThrow();
    expect(() => parseUnavailabilityInput({ ...valid, hoursDeducted: "abc" })).toThrow();
  });

  it("formats types and converts date-only to UTC Date", () => {
    expect(formatUnavailabilityType("DAY_OFF")).toBe("Folga");
    expect(formatUnavailabilityType("VACATION")).toBe("Férias");
    expect(toDateOnlyUtc("2026-12-10").toISOString()).toBe("2026-12-10T00:00:00.000Z");
  });
});
