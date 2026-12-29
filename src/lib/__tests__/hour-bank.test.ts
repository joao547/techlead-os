import { describe, expect, it } from "vitest";
import { computeHourBalanceAdjustments } from "@/lib/hour-bank";

describe("computeHourBalanceAdjustments", () => {
  it("retorna vazio quando não há mudança", () => {
    expect(
      computeHourBalanceAdjustments({
        oldMemberId: "m1",
        oldHoursDeducted: 8,
        newMemberId: "m1",
        newHoursDeducted: 8,
      }),
    ).toEqual([]);
  });

  it("mesmo membro 8->4 credita +4 (estorno parcial)", () => {
    expect(
      computeHourBalanceAdjustments({
        oldMemberId: "m1",
        oldHoursDeducted: 8,
        newMemberId: "m1",
        newHoursDeducted: 4,
      }),
    ).toEqual([{ teamMemberId: "m1", amountHours: 4 }]);
  });

  it("mesmo membro 4->8 debita -4", () => {
    expect(
      computeHourBalanceAdjustments({
        oldMemberId: "m1",
        oldHoursDeducted: 4,
        newMemberId: "m1",
        newHoursDeducted: 8,
      }),
    ).toEqual([{ teamMemberId: "m1", amountHours: -4 }]);
  });

  it("limpar (8->null) estorna +8", () => {
    expect(
      computeHourBalanceAdjustments({
        oldMemberId: "m1",
        oldHoursDeducted: 8,
        newMemberId: "m1",
        newHoursDeducted: null,
      }),
    ).toEqual([{ teamMemberId: "m1", amountHours: 8 }]);
  });

  it("preencher (null->2.5) debita -2.5", () => {
    expect(
      computeHourBalanceAdjustments({
        oldMemberId: "m1",
        oldHoursDeducted: null,
        newMemberId: "m1",
        newHoursDeducted: 2.5,
      }),
    ).toEqual([{ teamMemberId: "m1", amountHours: -2.5 }]);
  });

  it("troca de membro (A 8 -> B 8) estorna A e debita B", () => {
    expect(
      computeHourBalanceAdjustments({
        oldMemberId: "A",
        oldHoursDeducted: 8,
        newMemberId: "B",
        newHoursDeducted: 8,
      }),
    ).toEqual([
      { teamMemberId: "A", amountHours: 8 },
      { teamMemberId: "B", amountHours: -8 },
    ]);
  });

  it("troca de membro com mudança de horas (A 8 -> B 2)", () => {
    expect(
      computeHourBalanceAdjustments({
        oldMemberId: "A",
        oldHoursDeducted: 8,
        newMemberId: "B",
        newHoursDeducted: 2,
      }),
    ).toEqual([
      { teamMemberId: "A", amountHours: 8 },
      { teamMemberId: "B", amountHours: -2 },
    ]);
  });

  it("ambos null na troca não gera ajustes", () => {
    expect(
      computeHourBalanceAdjustments({
        oldMemberId: "A",
        oldHoursDeducted: null,
        newMemberId: "B",
        newHoursDeducted: null,
      }),
    ).toEqual([]);
  });

  it("arredonda para 2 casas decimais", () => {
    expect(
      computeHourBalanceAdjustments({
        oldMemberId: "m1",
        oldHoursDeducted: 1.126,
        newMemberId: "m1",
        newHoursDeducted: 0.456,
      }),
    ).toEqual([{ teamMemberId: "m1", amountHours: 0.67 }]);
  });
});
