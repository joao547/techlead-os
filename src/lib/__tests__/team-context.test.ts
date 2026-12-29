import { describe, expect, it } from "vitest";
import { buildTeamContextHref, parseTeamContext, withTeamContext } from "../team-context";

describe("team context", () => {
  it("parseTeamContext aceita uuid e ignora inválidos/all", () => {
    expect(parseTeamContext("11111111-1111-4111-8111-111111111111")).toBe("11111111-1111-4111-8111-111111111111");
    expect(parseTeamContext("all")).toBeNull();
    expect(parseTeamContext("")).toBeNull();
    expect(parseTeamContext("abc")).toBeNull();
    expect(parseTeamContext(undefined)).toBeNull();
  });

  it("withTeamContext preserva href e adiciona teamId", () => {
    expect(withTeamContext("/activities?status=DONE", "t1")).toBe("/activities?status=DONE&teamId=t1");
    expect(withTeamContext("/activities", null)).toBe("/activities");
  });

  it("buildTeamContextHref reseta filtros e mantém apenas o teamId", () => {
    expect(buildTeamContextHref("/activities", "memberId=m1&status=DONE&q=abc", "team-1")).toBe("/activities?teamId=team-1");
    expect(buildTeamContextHref("/daily", "teamId=old&memberId=m1&date=2026-12-10", null)).toBe("/daily");
  });
});
