import { describe, expect, it } from "vitest";
import { formatTeamMemberStatus, parseTeamMemberInput } from "@/lib/team-members";

describe("team member validation", () => {
  it("parses valid input and normalizes spaces", () => {
    const parsed = parseTeamMemberInput({
      name: "  Maria   Silva  ",
      roleTitle: "  Desenvolvedora   Backend ",
      status: "ACTIVE",
    });

    expect(parsed).toEqual({
      name: "Maria Silva",
      roleTitle: "Desenvolvedora Backend",
      status: "ACTIVE",
    });
  });

  it("defaults status to ACTIVE when omitted", () => {
    const parsed = parseTeamMemberInput({ name: "João", roleTitle: "QA" });
    expect(parsed.status).toBe("ACTIVE");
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
});
