import { describe, expect, it } from "vitest";
import { getBusinessWeekRange, isBusinessDay, parseDailyEntryInput } from "@/lib/daily";

describe("daily validation (TECH-004)", () => {
  it("aceita registro em dia útil", () => {
    const parsed = parseDailyEntryInput({
      teamMemberId: "11111111-1111-4111-8111-111111111111",
      date: "2026-12-07", // Monday
      yesterday: "  Ajustei   bugs  ",
      today: "  Vou  revisar PRs ",
      impediments: "  ",
      notes: "  daily  ",
    });
    expect(parsed.date).toBe("2026-12-07");
    expect(parsed.yesterday).toBe("Ajustei bugs");
    expect(parsed.today).toBe("Vou revisar PRs");
    expect(parsed.impediments).toBe("");
  });

  it("rejeita fim de semana", () => {
    expect(isBusinessDay("2026-12-12")).toBe(false); // Saturday
    expect(() => parseDailyEntryInput({
      teamMemberId: "11111111-1111-4111-8111-111111111111",
      date: "2026-12-12",
      yesterday: "x",
      today: "y",
    })).toThrow();
  });

  it("exige campos obrigatórios", () => {
    expect(() => parseDailyEntryInput({
      teamMemberId: "11111111-1111-4111-8111-111111111111",
      date: "2026-12-07",
      yesterday: "   ",
      today: "ok",
    })).toThrow();
  });

  it("calcula semana útil (seg-sex)", () => {
    const range = getBusinessWeekRange("2026-12-09"); // Wed
    expect(range.start).toBe("2026-12-07");
    expect(range.end).toBe("2026-12-11");
    expect(range.businessDays).toHaveLength(5);
  });
});
