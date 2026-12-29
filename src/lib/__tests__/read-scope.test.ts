import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PrismaClient } from "@prisma/client";
import { buildActivityWhere } from "@/lib/activity-filters";
import {
  NO_MEMBER_ID,
  dailyScopeWhere,
  filterMembersForScope,
  memberScopeWhere,
  resolveSelectedMemberId,
} from "@/lib/read-scope";
import { resolveTeamContext } from "@/lib/team-data";

const members = [
  { id: "m-1", name: "Member 1" },
  { id: "m-2", name: "Member 2" },
];

describe("read scope by role (unit)", () => {
  it("dailyScopeWhere: TECH_LEAD sees all, DEVELOPER sees own, no link matches nothing", () => {
    expect(dailyScopeWhere(true, "m-1")).toEqual({});
    expect(dailyScopeWhere(false, "m-1")).toEqual({ teamMemberId: "m-1" });
    expect(dailyScopeWhere(false, null)).toEqual({ teamMemberId: NO_MEMBER_ID });
    expect(dailyScopeWhere(false, undefined)).toEqual({ teamMemberId: NO_MEMBER_ID });
  });

  it("memberScopeWhere: TECH_LEAD sees all, DEVELOPER sees own, no link matches nothing", () => {
    expect(memberScopeWhere(true, "m-1")).toEqual({});
    expect(memberScopeWhere(false, "m-1")).toEqual({ id: "m-1" });
    expect(memberScopeWhere(false, null)).toEqual({ id: NO_MEMBER_ID });
    expect(memberScopeWhere(false, undefined)).toEqual({ id: NO_MEMBER_ID });
  });

  it("resolveSelectedMemberId: DEVELOPER cannot pick another member", () => {
    expect(resolveSelectedMemberId(true, "m-2", "m-1")).toBe("m-2");
    expect(resolveSelectedMemberId(false, "m-2", "m-1")).toBe("m-1");
    expect(resolveSelectedMemberId(false, "m-2", null)).toBeUndefined();
    expect(resolveSelectedMemberId(false, undefined, "m-1")).toBe("m-1");
  });

  it("filterMembersForScope: TECH_LEAD lists all, DEVELOPER lists only own, no link lists none", () => {
    expect(filterMembersForScope(members, true, "m-1")).toEqual(members);
    expect(filterMembersForScope(members, false, "m-1")).toEqual([members[0]]);
    expect(filterMembersForScope(members, false, null)).toEqual([]);
  });
});

const databaseUrl = process.env.DATABASE_URL;
const shouldRun = Boolean(databaseUrl);

describe.runIf(shouldRun)("read scope by role/team (integration)", () => {
  const prisma = new PrismaClient();
  const suffix = String(Date.now());
  const testDate = new Date("2026-12-28T00:00:00.000Z");
  let teamA: { id: string };
  let teamB: { id: string };
  let teamInactive: { id: string };
  let memberA: { id: string };
  let memberB: { id: string };
  let activityA: { id: string };
  let activityB: { id: string };

  beforeAll(async () => {
    teamA = await prisma.team.create({ data: { name: "ReadScope A " + suffix, status: "ACTIVE" } });
    teamB = await prisma.team.create({ data: { name: "ReadScope B " + suffix, status: "ACTIVE" } });
    teamInactive = await prisma.team.create({ data: { name: "ReadScope Inactive " + suffix, status: "INACTIVE" } });
    memberA = await prisma.teamMember.create({ data: { name: "ReadScope Member A", roleTitle: "Dev", status: "ACTIVE", teamId: teamA.id } });
    memberB = await prisma.teamMember.create({ data: { name: "ReadScope Member B", roleTitle: "Dev", status: "ACTIVE", teamId: teamB.id } });
    await prisma.dailyEntry.create({ data: { teamMemberId: memberA.id, date: testDate, yesterday: "- a", today: "- b" } });
    await prisma.dailyEntry.create({ data: { teamMemberId: memberB.id, date: testDate, yesterday: "- c", today: "- d" } });
    activityA = await prisma.activity.create({ data: { title: "ReadScope Activity A", assigneeMemberId: memberA.id, startDate: testDate, endDate: testDate, status: "PLANNED" } });
    activityB = await prisma.activity.create({ data: { title: "ReadScope Activity B", assigneeMemberId: memberB.id, startDate: testDate, endDate: testDate, status: "PLANNED" } });
  });

  afterAll(async () => {
    try {
      await prisma.activity.deleteMany({ where: { id: { in: [activityA?.id, activityB?.id].filter(Boolean) as string[] } } });
      await prisma.dailyEntry.deleteMany({ where: { teamMemberId: { in: [memberA?.id, memberB?.id].filter(Boolean) as string[] } } });
      await prisma.teamMember.deleteMany({ where: { id: { in: [memberA?.id, memberB?.id].filter(Boolean) as string[] } } });
      await prisma.team.deleteMany({ where: { id: { in: [teamA?.id, teamB?.id, teamInactive?.id].filter(Boolean) as string[] } } });
    } finally {
      await prisma.$disconnect();
    }
  });

  it("resolveTeamContext only resolves active teams and rejects invalid/inactive ids", async () => {
    const ok = await resolveTeamContext({ teamId: teamA.id });
    expect(ok.teamId).toBe(teamA.id);
    expect(ok.teams.some((t) => t.id === teamA.id)).toBe(true);
    expect(ok.teams.some((t) => t.id === teamInactive.id)).toBe(false);

    expect((await resolveTeamContext({ teamId: teamInactive.id })).teamId).toBeNull();
    expect((await resolveTeamContext({ teamId: "not-a-uuid" })).teamId).toBeNull();
    expect((await resolveTeamContext({ teamId: "all" })).teamId).toBeNull();
    expect((await resolveTeamContext({})).teamId).toBeNull();
  });

  it("daily scope: TECH_LEAD sees all, DEVELOPER sees only own, no link sees none", async () => {
    const teamIds = { in: [teamA.id, teamB.id] };

    const lead = await prisma.dailyEntry.findMany({
      where: { date: testDate, teamMember: { teamId: teamIds }, ...dailyScopeWhere(true, null) },
      select: { teamMemberId: true },
    });
    expect(new Set(lead.map((r) => r.teamMemberId))).toEqual(new Set([memberA.id, memberB.id]));

    const ownAsA = await prisma.dailyEntry.findMany({
      where: { date: testDate, teamMember: { teamId: teamIds }, ...dailyScopeWhere(false, memberA.id) },
      select: { teamMemberId: true },
    });
    expect(ownAsA.map((r) => r.teamMemberId)).toEqual([memberA.id]);

    const noLink = await prisma.dailyEntry.findMany({
      where: { date: testDate, teamMember: { teamId: teamIds }, ...dailyScopeWhere(false, null) },
    });
    expect(noLink).toHaveLength(0);
  });

  it("member scope: TECH_LEAD lists all, DEVELOPER lists only own, no link lists none", async () => {
    const teamIds = { in: [teamA.id, teamB.id] };

    const lead = await prisma.teamMember.findMany({
      where: { teamId: teamIds, ...memberScopeWhere(true, null) },
      select: { id: true },
    });
    expect(new Set(lead.map((m) => m.id))).toEqual(new Set([memberA.id, memberB.id]));

    const own = await prisma.teamMember.findMany({
      where: { teamId: teamIds, ...memberScopeWhere(false, memberA.id) },
      select: { id: true },
    });
    expect(own.map((m) => m.id)).toEqual([memberA.id]);

    const noLink = await prisma.teamMember.findMany({
      where: { teamId: teamIds, ...memberScopeWhere(false, null) },
    });
    expect(noLink).toHaveLength(0);
  });

  it("team filter in activities returns only assignees of the selected team", async () => {
    const ids = { in: [activityA.id, activityB.id] };

    const rowsA = await prisma.activity.findMany({
      where: { AND: [{ id: ids }, buildActivityWhere({ teamId: teamA.id })] },
      select: { id: true },
    });
    expect(rowsA.map((r) => r.id)).toEqual([activityA.id]);

    const rowsB = await prisma.activity.findMany({
      where: { AND: [{ id: ids }, buildActivityWhere({ teamId: teamB.id })] },
      select: { id: true },
    });
    expect(rowsB.map((r) => r.id)).toEqual([activityB.id]);
  });
});

describe.runIf(!shouldRun)("read scope by role/team (integration)", () => {
  it.skip("requires DATABASE_URL to run read scope integration tests", () => {});
});
