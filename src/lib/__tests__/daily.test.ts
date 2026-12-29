import { describe, expect, it } from "vitest";
import { classifyDailyDay, getBusinessWeekRange, isBusinessDay, parseDailyEntryInput, type DailyMemberRef } from "@/lib/daily";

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

  it("preserva itens em linhas separadas", () => {
    const parsed = parseDailyEntryInput({
      teamMemberId: "11111111-1111-4111-8111-111111111111",
      date: "2026-12-07",
      yesterday: "- Feito item 1\n-   Feito   item 2 \n\n",
      today: "  - Fazer A\n  - Fazer B",
      impediments: "- Bloqueio",
      notes: "- Nota 1\n- Nota 2",
    });
    expect(parsed.yesterday).toBe("- Feito item 1\n- Feito item 2");
    expect(parsed.today).toBe("- Fazer A\n- Fazer B");
    expect(parsed.impediments).toBe("- Bloqueio");
    expect(parsed.notes).toBe("- Nota 1\n- Nota 2");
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

describe("classifyDailyDay (FEAT-003)", () => {
  const members: DailyMemberRef[] = [
    { id: "m-ana", name: "Ana" },
    { id: "m-bruno", name: "Bruno" },
    { id: "m-carla", name: "Carla" },
  ];

  it("classifica pendentes em dia útil", () => {
    const result = classifyDailyDay({
      dateIso: "2026-12-09", // Wednesday
      activeMembers: members,
      registeredMemberIds: ["m-ana"],
      absentMemberIds: [],
    });

    expect(result.isBusinessDay).toBe(true);
    expect(result.expected.map((m) => m.id)).toEqual(["m-ana", "m-bruno", "m-carla"]);
    expect(result.registered.map((m) => m.id)).toEqual(["m-ana"]);
    expect(result.pending.map((m) => m.id)).toEqual(["m-bruno", "m-carla"]);
    expect(result.absent).toEqual([]);
  });

  it("não cobra membro ausente e o separa dos esperados", () => {
    const result = classifyDailyDay({
      dateIso: "2026-12-09",
      activeMembers: members,
      registeredMemberIds: ["m-ana"],
      absentMemberIds: ["m-bruno"],
    });

    expect(result.absent.map((m) => m.id)).toEqual(["m-bruno"]);
    expect(result.expected.map((m) => m.id)).toEqual(["m-ana", "m-carla"]);
    expect(result.registered.map((m) => m.id)).toEqual(["m-ana"]);
    expect(result.pending.map((m) => m.id)).toEqual(["m-carla"]);
  });

  it("retorna pending vazio quando todos os esperados registraram", () => {
    const result = classifyDailyDay({
      dateIso: "2026-12-09",
      activeMembers: members,
      registeredMemberIds: ["m-ana", "m-bruno", "m-carla"],
      absentMemberIds: ["m-bruno"],
    });

    expect(result.expected.map((m) => m.id)).toEqual(["m-ana", "m-carla"]);
    expect(result.registered.map((m) => m.id)).toEqual(["m-ana", "m-carla"]);
    expect(result.pending).toEqual([]);
  });

  it("não cobra pendência em dia não útil", () => {
    const result = classifyDailyDay({
      dateIso: "2026-12-12", // Saturday
      activeMembers: members,
      registeredMemberIds: [],
      absentMemberIds: ["m-bruno"],
    });

    expect(result).toEqual({
      isBusinessDay: false,
      expected: [],
      registered: [],
      pending: [],
      absent: [],
    });
  });

  it("conta registrado entre os esperados corretamente", () => {
    const result = classifyDailyDay({
      dateIso: "2026-12-09",
      activeMembers: members,
      registeredMemberIds: ["m-ana", "m-bruno", "m-carla"],
      absentMemberIds: ["m-carla"],
    });

    expect(result.registered.map((m) => m.id)).toEqual(["m-ana", "m-bruno"]);
    expect(result.pending).toEqual([]);
    expect(result.expected).toHaveLength(2);
  });

  it("preserva ordem estável dos membros ativos", () => {
    const shuffled: DailyMemberRef[] = [
      { id: "m-carla", name: "Carla" },
      { id: "m-ana", name: "Ana" },
      { id: "m-bruno", name: "Bruno" },
    ];
    const result = classifyDailyDay({
      dateIso: "2026-12-09",
      activeMembers: shuffled,
      registeredMemberIds: ["m-bruno"],
      absentMemberIds: ["m-ana"],
    });

    expect(result.expected.map((m) => m.id)).toEqual(["m-carla", "m-bruno"]);
    expect(result.registered.map((m) => m.id)).toEqual(["m-bruno"]);
    expect(result.pending.map((m) => m.id)).toEqual(["m-carla"]);
    expect(result.absent.map((m) => m.id)).toEqual(["m-ana"]);
  });
});
