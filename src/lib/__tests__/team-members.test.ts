import { describe, expect, it } from "vitest";
import { formatHourBalance, formatTeamMemberStatus, parseTeamMemberInput } from "@/lib/team-members";

describe("team member validation", () => {
  it("parses valid input and normalizes spaces", () => {
    const parsed = parseTeamMemberInput({
      name: "  Maria   Silva  ",
      roleTitle: "  Desenvolvedora   Backend ",
      status: "ACTIVE",
      hourBalance: "8",
      teamId: "11111111-1111-4111-8111-111111111111",
    });

    expect(parsed).toEqual({
      name: "Maria Silva",
      roleTitle: "Desenvolvedora Backend",
      status: "ACTIVE",
      hourBalance: 8,
      teamId: "11111111-1111-4111-8111-111111111111",
    });
  });

  it("defaults status to ACTIVE and hourBalance to 0 when omitted", () => {
    const parsed = parseTeamMemberInput({ name: "João", roleTitle: "QA" });
    expect(parsed.status).toBe("ACTIVE");
    expect(parsed.hourBalance).toBe(0);
    expect(parsed.teamId ?? null).toBeNull();
  });

  it("rejects missing name", () => {
    expect(() => parseTeamMemberInput({ name: "   ", roleTitle: "Dev" })).toThrow();
  });

  it("rejects missing roleTitle", () => {
    expect(() => parseTeamMemberInput({ name: "João", roleTitle: "" })).toThrow();
  });

  it("rejects invalid status", () => {
    expect(() =>
      parseTeamMemberInput({ name: "João", roleTitle: "Dev", status: "PAUSED" }),
    ).toThrow();
  });

  it("formats status labels in pt-BR", () => {
    expect(formatTeamMemberStatus("ACTIVE")).toBe("Ativo");
    expect(formatTeamMemberStatus("INACTIVE")).toBe("Inativo");
  });

  it("parses negative and decimal hour balance", () => {
    expect(parseTeamMemberInput({ name: "João", roleTitle: "Dev", hourBalance: "-1,5" }).hourBalance).toBe(-1.5);
    expect(parseTeamMemberInput({ name: "João", roleTitle: "Dev", hourBalance: 2.25 }).hourBalance).toBe(2.25);
  });

  it("rejects invalid hour balance", () => {
    expect(() => parseTeamMemberInput({ name: "João", roleTitle: "Dev", hourBalance: "abc" })).toThrow();
  });

  it("formats hour balance for display", () => {
    expect(formatHourBalance(8)).toBe("8h00m");
    expect(formatHourBalance(1.5)).toBe("1h30m");
    expect(formatHourBalance(-2.25)).toBe("-2h15m");
  });
});
