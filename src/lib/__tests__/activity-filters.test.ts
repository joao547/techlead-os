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

  it("parses q trimmed and overdue=1 as active", () => {
    const parsed = parseActivityFilters({ q: "  plano  ", overdue: "1" });

    expect(parsed.q).toBe("plano");
    expect(parsed.qActivityNumber).toBeUndefined();
    expect(parsed.overdue).toBe(true);
  });

  it("parses q code into qActivityNumber", () => {
    const parsed = parseActivityFilters({ q: "TL-12" });

    expect(parsed.q).toBe("TL-12");
    expect(parsed.qActivityNumber).toBe(12);
  });

  it("ignores empty q and inactive overdue", () => {
    const parsed = parseActivityFilters({ q: "   ", overdue: "0" });

    expect(parsed.q).toBeUndefined();
    expect(parsed.qActivityNumber).toBeUndefined();
    expect(parsed.overdue).toBeUndefined();
  });

  it("builds title search when q is not a code", () => {
    const where = buildActivityWhere(parseActivityFilters({ q: "plano" }));

    expect(where).toEqual({
      AND: [{ OR: [{ title: { contains: "plano", mode: "insensitive" } }] }],
    });
  });

  it("builds title OR activityNumber search when q is a code", () => {
    const where = buildActivityWhere(parseActivityFilters({ q: "TL-12" }));

    expect(where).toEqual({
      AND: [
        {
          OR: [
            { title: { contains: "TL-12", mode: "insensitive" } },
            { activityNumber: 12 },
          ],
        },
      ],
    });
  });

  it("builds overdue filter using todayIso", () => {
    const where = buildActivityWhere({ overdue: true }, { todayIso: "2026-12-10" });

    expect(where).toEqual({
      AND: [
        { endDate: { lt: new Date("2026-12-10T00:00:00.000Z") } },
        { status: { not: "DONE" } },
      ],
    });
  });

  it("ignores overdue when todayIso is not provided", () => {
    expect(buildActivityWhere({ overdue: true })).toEqual({});
  });

  it("combines overdue with existing filters", () => {
    const where = buildActivityWhere(
      { assigneeMemberId: "m1", status: "IN_PROGRESS", overdue: true },
      { todayIso: "2026-12-10" },
    );

    expect(where).toEqual({
      AND: [
        { assigneeMemberId: "m1" },
        { status: "IN_PROGRESS" },
        { endDate: { lt: new Date("2026-12-10T00:00:00.000Z") } },
        { status: { not: "DONE" } },
      ],
    });
  });
});


