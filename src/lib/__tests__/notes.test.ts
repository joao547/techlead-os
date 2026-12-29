import { describe, expect, it } from "vitest";
import { ZodError } from "zod";
import {
  deriveNoteTitle,
  noteScopeWhere,
  NOTE_CONTENT_MAX_LENGTH,
  NOTE_DERIVED_TITLE_MAX_LENGTH,
  NOTE_TITLE_MAX_LENGTH,
  parseNoteInput,
  parseNoteScope,
} from "@/lib/notes";

function captureZodError(fn: () => unknown): ZodError {
  try {
    fn();
  } catch (error) {
    if (error instanceof ZodError) return error;
    throw error;
  }
  throw new Error("Expected ZodError");
}

describe("deriveNoteTitle (RN-15.2)", () => {
  it("usa o título informado com trim quando preenchido", () => {
    expect(deriveNoteTitle("  Minha anotação  ", "Conteúdo qualquer")).toBe("Minha anotação");
  });

  it("usa o conteúdo quando o título estiver ausente, vazio ou só com espaços", () => {
    expect(deriveNoteTitle(null, "Primeiro parágrafo")).toBe("Primeiro parágrafo");
    expect(deriveNoteTitle(undefined, "Primeiro parágrafo")).toBe("Primeiro parágrafo");
    expect(deriveNoteTitle("   ", "Primeiro parágrafo")).toBe("Primeiro parágrafo");
  });

  it("normaliza trim e colapsa espaços e quebras de linha em espaço simples", () => {
    const content = "  Linha um\n\n  Linha   dois\tlinha três  ";
    expect(deriveNoteTitle(null, content)).toBe("Linha um Linha dois linha três");
  });

  it("conteúdo em múltiplas linhas vira texto corrido", () => {
    const content = "Primeira linha\r\nSegunda linha\r\nTerceira linha";
    const result = deriveNoteTitle(null, content);
    expect(result).toBe("Primeira linha Segunda linha Terceira linha");
    expect(result).not.toMatch(/[\r\n]/);
  });

  it("mantém sem reticências quando o conteúdo normalizado tem exatamente 60 caracteres", () => {
    const content = "a".repeat(NOTE_DERIVED_TITLE_MAX_LENGTH);
    const result = deriveNoteTitle(null, content);
    expect(result).toBe(content);
    expect(result.length).toBe(60);
    expect(result.endsWith("…")).toBe(false);
  });

  it("trunca em 60 caracteres com reticências quando excede o limite", () => {
    const content = "b".repeat(NOTE_DERIVED_TITLE_MAX_LENGTH + 1);
    const result = deriveNoteTitle(null, content);
    expect(result).toBe(`${"b".repeat(59)}…`);
    expect(result.length).toBeLessThanOrEqual(NOTE_DERIVED_TITLE_MAX_LENGTH);
    expect(result.endsWith("…")).toBe(true);
  });

  it("remove espaços residuais antes das reticências ao truncar", () => {
    const content = `${"c".repeat(58)} ${"d".repeat(10)}`;
    const result = deriveNoteTitle(null, content);
    expect(result).toBe(`${"c".repeat(58)}…`);
    expect(result.length).toBeLessThanOrEqual(NOTE_DERIVED_TITLE_MAX_LENGTH);
  });
});

describe("parseNoteInput (RN-15.1)", () => {
  it("normaliza entrada válida: trim em título/conteúdo e flag pública via checkbox", () => {
    const parsed = parseNoteInput({
      title: "  Meu título  ",
      content: "  Meu conteúdo  ",
      isPublic: "on",
    });
    expect(parsed).toEqual({ title: "Meu título", content: "Meu conteúdo", isPublic: true });
  });

  it("transforma título vazio ou não-string em null", () => {
    expect(parseNoteInput({ title: "", content: "Conteúdo" }).title).toBeNull();
    expect(parseNoteInput({ title: "   ", content: "Conteúdo" }).title).toBeNull();
    expect(parseNoteInput({ content: "Conteúdo" }).title).toBeNull();
    expect(parseNoteInput({ title: 123, content: "Conteúdo" }).title).toBeNull();
    expect(parseNoteInput({ title: null, content: "Conteúdo" }).title).toBeNull();
  });

  it("rejeita conteúdo ausente, vazio ou só com espaços/quebras", () => {
    for (const content of [undefined, "", "   ", "\n\t  \r\n", 123]) {
      const error = captureZodError(() => parseNoteInput({ title: "T", content }));
      const issue = error.issues.find((item) => item.path[0] === "content");
      expect(issue?.message).toBe("Informe o conteúdo da anotação.");
    }
  });

  it("respeita os limites de título (120) e conteúdo (10000)", () => {
    const withMaxTitle = parseNoteInput({
      title: "t".repeat(NOTE_TITLE_MAX_LENGTH),
      content: "c".repeat(NOTE_CONTENT_MAX_LENGTH),
    });
    expect(withMaxTitle.title).toHaveLength(NOTE_TITLE_MAX_LENGTH);
    expect(withMaxTitle.content).toHaveLength(NOTE_CONTENT_MAX_LENGTH);

    const titleError = captureZodError(() =>
      parseNoteInput({ title: "t".repeat(NOTE_TITLE_MAX_LENGTH + 1), content: "ok" }),
    );
    expect(titleError.issues.find((item) => item.path[0] === "title")?.message).toBe(
      "O título deve ter no máximo 120 caracteres.",
    );

    const contentError = captureZodError(() =>
      parseNoteInput({ content: "c".repeat(NOTE_CONTENT_MAX_LENGTH + 1) }),
    );
    expect(contentError.issues.find((item) => item.path[0] === "content")?.message).toMatch(
      /no máximo 10000 caracteres/,
    );
  });

  it("aceita true, \"true\", \"on\" e \"1\" como pública e demais valores como privada", () => {
    for (const value of [true, "true", "on", "1"]) {
      expect(parseNoteInput({ content: "ok", isPublic: value }).isPublic).toBe(true);
    }
    for (const value of [undefined, null, false, "", "false", "off", "0", "yes", "public"]) {
      expect(parseNoteInput({ content: "ok", isPublic: value }).isPublic).toBe(false);
    }
  });
});

describe("parseNoteScope", () => {
  it("retorna public somente para o valor exato \"public\"", () => {
    expect(parseNoteScope("public")).toBe("public");
  });

  it("cai em mine para ausente, vazio ou valores inválidos", () => {
    for (const value of [undefined, null, "", "mine", "PUBLIC", " public ", "publica", 1, true]) {
      expect(parseNoteScope(value)).toBe("mine");
    }
  });
});

describe("noteScopeWhere", () => {
  it("filtra por autor em mine", () => {
    expect(noteScopeWhere("mine", "user-1")).toEqual({ authorUserId: "user-1" });
  });

  it("filtra por públicas em public", () => {
    expect(noteScopeWhere("public", "user-1")).toEqual({ isPublic: true });
  });
});