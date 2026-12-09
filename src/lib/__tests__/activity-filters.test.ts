import { describe, expect, it } from "vitest";
import { buildActivityWhere, parseActivityFilters } from "@/lib/activity-filters";

describe("activity filters", () => {
  it("pações valid filters", () => {
    const parsed = parseActivityFilters({
      memberId: "m1",
      status: "PLANNED",
      from: "2026-12-01",
      to: "2026-12-31",
    });
    expect(parsed).toEqual({
      assigneeMemberId: "m1",
      status: "PLANNED",
      from: "2026-12-01",
      to: "2026-12-31",
    });
  });

  it("ignores inválid status and dates", () => {
    const parsed = parseActivityFilters({
      memberId: "m1",
      status: "INVALID",
      from: "bad",
      to: "2026-99-99",
    });
    expect(parsed).toEqual({ assigneeMemberId: "m1" });
  });

  it("drops inválid date range combination (keeps from)", () => {
    const parsed = parseActivityFilters({
      from: "2026-12-10",
      to: "2026-12-01",
    });
    expect(parsed).toEqual({ from: "2026-12-10" });
  });

  it("builds prisma where with overlap logic and status/member", () => {
    const where = buildActivityWhere({
      assigneeMemberId: "m1",
      status: "IN_PROGRESS",
      from: "2026-12-01",
      to: "2026-12-31",
    });

    expect(where).toMatchObject({
      AND: [
        { assigneeMemberId: "m1" },
        { status: "IN_PROGRESS" },
        { endDate: { gte: new Date("2026-12-01T00:00:00.000Z") } },
        { startDate: { lte: new Date("2026-12-31T00:00:00.000Z") } },
      ],
    });
  });

  it("returns empty where when no filters", () => {
    expect(buildActivityWhere({})).toEqual({});
  });
});


