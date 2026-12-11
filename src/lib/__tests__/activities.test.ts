import { describe, expect, it } from "vitest";
import {
  formatActivityCode,
  formatActivityStatus,
  parseActivityCodeQuery,
  parseActivityInput,
  toDateOnlyUtc,
} from "@/lib/activities";

const valid = {
  title: "  Revisar   PR  ",
  description: "  Verificar   testes  ",
  assigneeMemberId: "11111111-1111-4111-8111-111111111111",
  startDate: "2026-12-10",
  endDate: "2026-12-12",
  status: "PLANNED" as const,
};

describe("activity validation", () => {
  it("pações valid input and normalizes text", () => {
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

  it("rejects inválid assignee id", () => {
    expect(() => parseActivityInput({ ...valid, assigneeMemberId: "abc" })).toThrow();
  });

  it("rejects inválid date range", () => {
    expect(() => parseActivityInput({ ...valid, startDate: "2026-12-13", endDate: "2026-12-12" })).toThrow();
  });

  it("rejects inválid status", () => {
    expect(() => parseActivityInput({ ...valid, status: "TODO" as any })).toThrow();
  });

  it("formats statuses and converts date-only to UTC Date", () => {
    expect(formatActivityStatus("PLANNED")).toBe("A fazer");
    expect(formatActivityStatus("IN_PROGRESS")).toBe("Em progresso");
    expect(formatActivityStatus("BLOCKED")).toBe("Bloqueado");
    expect(formatActivityStatus("DONE")).toBe("Concluído");
    expect(toDateOnlyUtc("2026-12-10").toISOString()).toBe("2026-12-10T00:00:00.000Z");
  });

  it("formats activity human code as TL-<n>", () => {
    expect(formatActivityCode(1)).toBe("TL-1");
    expect(formatActivityCode(108)).toBe("TL-108");
  });

  it.each(["TL-12", "tl12", "TL0012", "0012", "12", "tl-12", "  TL-12  "])(
    "parses activity code query %j as 12",
    (value) => {
      expect(parseActivityCodeQuery(value)).toBe(12);
    },
  );

  it.each(["abc", "TL-", "0", "", "   ", "abc12", "TL-12x", "TL 12"])(
    "rejects %j as an activity code query",
    (value) => {
      expect(parseActivityCodeQuery(value)).toBeUndefined();
    },
  );
});
