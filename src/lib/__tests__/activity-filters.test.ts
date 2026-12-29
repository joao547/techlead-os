import { describe, expect, it } from "vitest";
import { buildActivityWhere, parseActivityFilters } from "../activity-filters";

describe("activity filters", () => {
  it("keeps valid filters", () => {
    const parsed = parseActivityFilters({
      memberId: "m1",
      status: "PLANNED",
      from: "2026-02-10",
      to: "2026-02-20",
    });

    expect(parsed).toEqual({
      assigneeMemberId: "m1",
      status: "PLANNED",
      from: "2026-02-10",
      to: "2026-02-20",
    });
  });

  it("drops invalid values", () => {
    const parsed = parseActivityFilters({
      status: "INVALID",
      from: "2026-02-20",
      to: "2026-02-10",
    });

    expect(parsed.status).toBeUndefined();
    expect(parsed.from).toBeUndefined();
    expect(parsed.to).toBeUndefined();
  });

  it("keeps unilateral from filter", () => {
    const parsed = parseActivityFilters({ from: "2026-02-10" });
    expect(parsed.from).toBe("2026-02-10");
    expect(parsed.to).toBeUndefined();
    const where = buildActivityWhere(parsed);
    expect(where).toMatchObject({
      AND: [{ endDate: { gte: new Date("2026-02-10T00:00:00.000Z") } }],
    });
  });

  it("keeps unilateral to filter", () => {
    const parsed = parseActivityFilters({ to: "2026-02-20" });
    expect(parsed.to).toBe("2026-02-20");
    expect(parsed.from).toBeUndefined();
    const where = buildActivityWhere(parsed);
    expect(where).toMatchObject({
      AND: [{ startDate: { lte: new Date("2026-02-20T00:00:00.000Z") } }],
    });
  });

  it("builds overlap query and assignee filter", () => {
    const where = buildActivityWhere({
      assigneeMemberId: "m1",
      status: "IN_PROGRESS",
      from: "2026-02-10",
      to: "2026-02-20",
    });

    expect(where).toMatchObject({
      AND: [
        { assigneeMemberId: "m1" },
        { status: "IN_PROGRESS" },
        { startDate: { lte: new Date("2026-02-20T00:00:00.000Z") } },
        { endDate: { gte: new Date("2026-02-10T00:00:00.000Z") } },
      ],
    });
  });

  it("parses text query and builds OR title/activityNumber filter", () => {
    const parsed = parseActivityFilters({ q: " TL-001 " });
    expect(parsed.q).toBe("TL-001");
    expect(parsed.qActivityNumber).toBe(1);

    const where = buildActivityWhere(parsed);
    expect(where).toMatchObject({
      AND: [
        {
          OR: [
            { title: { contains: "TL-001", mode: "insensitive" } },
            { activityNumber: 1 },
          ],
        },
      ],
    });
  });

  it("builds title-only search when query is not a TL code", () => {
    const parsed = parseActivityFilters({ q: "dashboard" });
    expect(parsed.qActivityNumber).toBeUndefined();
    const where = buildActivityWhere(parsed);
    expect(where).toMatchObject({
      AND: [{ OR: [{ title: { contains: "dashboard", mode: "insensitive" } }] }],
    });
  });

  it("builds overdue filter (endDate < today and status != DONE)", () => {
    const parsed = parseActivityFilters({ overdue: "1" });
    expect(parsed.overdue).toBe(true);
    const where = buildActivityWhere(parsed, { todayIso: "2026-12-10" });
    expect(where).toMatchObject({
      AND: [
        { endDate: { lt: new Date("2026-12-10T00:00:00.000Z") } },
        { status: { not: "DONE" } },
      ],
    });
  });

  it("builds team filter by assignee teamId", () => {
    const parsed = parseActivityFilters({ teamId: "team-1" });
    expect(parsed.teamId).toBe("team-1");
    const where = buildActivityWhere(parsed);
    expect(where).toMatchObject({
      AND: [{ assignee: { teamId: "team-1" } }],
    });
  });
});
