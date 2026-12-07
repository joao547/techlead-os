import { describe, expect, it } from "vitest";
import { formatActivityCode, formatActivityStatus, parseActivityInput, toDateOnlyUtc } from "@/lib/activities";

const valid = {
  title: "  Revisar   PR  ",
  description: "  Verificar   testes  ",
  assigneeMemberId: "11111111-1111-4111-8111-111111111111",
  startDate: "2026-12-10",
  endDate: "2026-12-12",
  status: "PLANNED" as const,
};

describe("activity validation", () => {
  it("parses valid input and normalizes text", () => {
    const parsed = parseActivityInput(valid);
    expect(parsed.title).toBe("Revisar PR");
    expect(parsed.description).toBe("Verificar testes");
  });

  it("accepts empty description", () => {
    const parsed = parseActivityInput({ ...valid, description: "   " });
    expect(parsed.description).toBe("");
  });

  it("rejects missing title", () => {
    expect(() => parseActivityInput({ ...valid, title: "  " })).toThrow();
  });

  it("rejects invalid assignee id", () => {
    expect(() => parseActivityInput({ ...valid, assigneeMemberId: "abc" })).toThrow();
  });

  it("rejects invalid date range", () => {
    expect(() => parseActivityInput({ ...valid, startDate: "2026-12-13", endDate: "2026-12-12" })).toThrow();
  });

  it("rejects invalid status", () => {
    expect(() => parseActivityInput({ ...valid, status: "TODO" as any })).toThrow();
  });

  it("formats statuses and converts date-only to UTC Date", () => {
    expect(formatActivityStatus("PLANNED")).toBe("A fazer");
    expect(formatActivityStatus("IN_PROGRESS")).toBe("Em progresso");
    expect(formatActivityStatus("BLOCKED")).toBe("Em revisão");
    expect(formatActivityStatus("DONE")).toBe("Concluído");
    expect(toDateOnlyUtc("2026-12-10").toISOString()).toBe("2026-12-10T00:00:00.000Z");
  });

  it("formats activity human code as TL-<n>", () => {
    expect(formatActivityCode(1)).toBe("TL-1");
    expect(formatActivityCode(108)).toBe("TL-108");
  });
});
