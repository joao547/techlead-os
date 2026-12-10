import { describe, expect, it } from "vitest";
import {
  DEFAULT_AVAILABILITY_RISK_DAYS,
  isValidDateRange,
  normalizeEmail,
  parseAvailabilityRiskDays,
  parseAvailabilityRiskDaysInput,
} from "@/lib/validators";

describe("validators", () => {
  it("uses default risk days = 3 (documented default)", () => {
    expect(DEFAULT_AVAILABILITY_RISK_DAYS).toBe(3);
  });

  it("accepts risk days 0 and positive integers", () => {
    expect(parseAvailabilityRiskDays(0)).toBe(0);
    expect(parseAvailabilityRiskDays(7)).toBe(7);
  });

  it("rejects invalid risk days values", () => {
    expect(() => parseAvailabilityRiskDays(-1)).toThrow();
    expect(() => parseAvailabilityRiskDays(1.5)).toThrow();
    expect(() => parseAvailabilityRiskDays("3")).toThrow();
  });

  it("parses risk days input from form values", () => {
    expect(parseAvailabilityRiskDaysInput("0")).toBe(0);
    expect(parseAvailabilityRiskDaysInput(" 4 ")).toBe(4);
    expect(() => parseAvailabilityRiskDaysInput("")).toThrow();
    expect(() => parseAvailabilityRiskDaysInput("-2")).toThrow();
  });

  it("validates date rações (YYYY-MM-DD)", () => {
    expect(isValidDateRange("2026-12-10", "2026-12-20")).toBe(true);
    expect(isValidDateRange("2026-12-20", "2026-12-20")).toBe(true);
    expect(isValidDateRange("2026-12-21", "2026-12-20")).toBe(false);
  });

  it("rejects inválid ISO dates", () => {
    expect(isValidDateRange("2026-02-30", "2026-03-01")).toBe(false);
    expect(isValidDateRange("10/12/2026", "2026-12-10")).toBe(false);
  });

  it("normalizes email", () => {
    expect(normalizeEmail("  TechLead@Example.com ")).toBe("techlead@example.com");
  });
});
