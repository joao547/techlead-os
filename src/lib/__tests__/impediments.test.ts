import { describe, expect, it } from "vitest";
import { parseCreateImpedimentInput, parseResolveImpedimentInput } from "@/lib/impediments";

describe("impediments validation (TECH-003)", () => {
  it("exige justificativa para criar impedimento", () => {
    expect(() => parseCreateImpedimentInput({ reason: "   " })).toThrow();
    expect(parseCreateImpedimentInput({ reason: "  Falta acesso  " }).reason).toBe("Falta acesso");
  });

  it("exige texto de resolução para resolver impedimento", () => {
    expect(() => parseResolveImpedimentInput({ resolution: "" })).toThrow();
    expect(parseResolveImpedimentInput({ resolution: "  Ajustado acesso  " }).resolution).toBe("Ajustado acesso");
  });
});
