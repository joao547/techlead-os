import { describe, expect, it } from "vitest";
import { parseTeamInput } from "../teams";

describe("teams lib", () => {
  it("normaliza nome e status padrão", () => {
    expect(parseTeamInput({ name: "  Time   Plataforma  ", status: "ACTIVE" })).toEqual({
      name: "Time Plataforma",
      status: "ACTIVE",
    });
  });

  it("rejeita nome vazio", () => {
    expect(() => parseTeamInput({ name: "   ", status: "ACTIVE" })).toThrow();
  });
});
