import { describe, expect, it } from "vitest";
import { evaluateAvailabilityConflicts } from "@/lib/availability-conflicts";

const base = {
  assigneeMemberId: "member-1",
  assigneeName: "Maria Silva",
  activityStartDate: "2026-12-10",
  activityEndDate: "2026-12-20",
  riskDays: 3,
};

describe("evaluateAvailabilityConflicts", () => {
  it("returns no warnings when gap is greater than risk days", () => {
    const result = evaluateAvailabilityConflicts({
      ...base,
      unavailabilities: [
        { id: "u1", type: "VACATION", startDate: "2026-12-25", endDate: "2026-12-28" },
      ],
    });
    expect(result.hasWarnings).toBe(false);
    expect(result.warnings).toEqual([]);
  });

  it("detects direct conflict on overlap", () => {
    const result = evaluateAvailabilityConflicts({
      ...base,
      unavailabilities: [
        { id: "u1", type: "VACATION", startDate: "2026-12-18", endDate: "2026-12-22" },
      ],
    });
    expect(result.warnings).toHaveLength(1);
    expect(result.warnings[0].type).toBe("DIRECT_CONFLICT");
    expect(result.warnings[0].gapDays).toBeNull();
  });

  it("detects direct conflict when activity fully contains unavailability", () => {
    const result = evaluateAvailabilityConflicts({
      ...base,
      activityStartDate: "2026-12-10",
      activityEndDate: "2026-12-30",
      unavailabilities: [
        { id: "u1", type: "DAY_OFF", startDate: "2026-12-15", endDate: "2026-12-16" },
      ],
    });
    expect(result.warnings[0].type).toBe("DIRECT_CONFLICT");
  });

  it("detects near risk when gap equals configured risk days", () => {
    const result = evaluateAvailabilityConflicts({
      ...base,
      riskDays: 3,
      unavailabilities: [
        { id: "u1", type: "VACATION", startDate: "2026-12-23", endDate: "2026-12-24" },
      ],
    });
    expect(result.warnings[0]).toMatchObject({ type: "NEAR_END_RISK", gapDays: 3 });
  });

  it("treats same-day boundary as direct conflict (overlap precedence)", () => {
    const result = evaluateAvailabilityConflicts({
      ...base,
      unavailabilities: [
        { id: "u1", type: "DAY_OFF", startDate: "2026-12-20", endDate: "2026-12-20" },
      ],
    });
    expect(result.warnings[0]).toMatchObject({ type: "DIRECT_CONFLICT", gapDays: null });
  });

  it("does not warn when gap is just outside the limit", () => {
    const result = evaluateAvailabilityConflicts({
      ...base,
      riskDays: 3,
      unavailabilities: [
        { id: "u1", type: "VACATION", startDate: "2026-12-24", endDate: "2026-12-25" },
      ],
    });
    expect(result.hasWarnings).toBe(false);
  });

  it("returns all relevant warnings for multiple records and both types", () => {
    const result = evaluateAvailabilityConflicts({
      ...base,
      activityEndDate: "2026-12-21",
      riskDays: 3,
      unavailabilities: [
        { id: "u2", type: "DAY_OFF", startDate: "2026-12-23", endDate: "2026-12-23" }, // gap 2
        { id: "u1", type: "VACATION", startDate: "2026-12-19", endDate: "2026-12-22" }, // direct
      ],
    });
    expect(result.warnings).toHaveLength(2);
    expect(result.warnings[0].type).toBe("DIRECT_CONFLICT");
    expect(result.warnings[1].type).toBe("NEAR_END_RISK");
    expect(result.warnings[1].unavailabilityType).toBe("DAY_OFF");
  });

  it("changing riskDays changes the result", () => {
    const input = {
      ...base,
      unavailabilities: [
        { id: "u1", type: "VACATION" as const, startDate: "2026-12-24", endDate: "2026-12-25" },
      ],
    };
    expect(evaluateAvailabilityConflicts({ ...input, riskDays: 3 }).hasWarnings).toBe(false);
    expect(evaluateAvailabilityConflicts({ ...input, riskDays: 4 }).hasWarnings).toBe(true);
  });

  it("throws validation error for invalid activity date range", () => {
    expect(() =>
      evaluateAvailabilityConflicts({
        ...base,
        activityStartDate: "2026-12-21",
        activityEndDate: "2026-12-20",
        unavailabilities: [],
      }),
    ).toThrow(/Período da atividade inválido/);
  });

  it("throws validation error for invalid risk days config", () => {
    expect(() =>
      evaluateAvailabilityConflicts({
        ...base,
        riskDays: -1,
        unavailabilities: [],
      }),
    ).toThrow();
  });
});
