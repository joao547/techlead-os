import { describe, expect, it } from "vitest";
import { formatUserRole, parseCreateUserInput, parseUpdateUserInput } from "@/lib/users";

describe("users validation", () => {
  it("normaliza criação de usuário", () => {
    const parsed = parseCreateUserInput({
      name: "  Ana   Silva ",
      email: "  ANA@Email.com ",
      role: "TECH_LEAD",
      password: "senha-segura",
      isActive: "true",
    });
    expect(parsed.name).toBe("Ana Silva");
    expect(parsed.email).toBe("ana@email.com");
    expect(parsed.role).toBe("TECH_LEAD");
    expect(parsed.isActive).toBe(true);
  });

  it("rejeita senha curta na criação", () => {
    expect(() => parseCreateUserInput({
      name: "Ana",
      email: "ana@email.com",
      role: "DEVELOPER",
      password: "123",
      isActive: "true",
    })).toThrow();
  });

  it("aceita atualização sem troca de senha", () => {
    const parsed = parseUpdateUserInput({
      name: "Ana",
      email: "ana@email.com",
      role: "DEVELOPER",
      isActive: "false",
      password: "",
    });
    expect(parsed.password).toBe("");
    expect(parsed.isActive).toBe(false);
  });

  it("rejeita troca de senha curta", () => {
    expect(() => parseUpdateUserInput({
      name: "Ana",
      email: "ana@email.com",
      role: "DEVELOPER",
      isActive: "true",
      password: "123",
    })).toThrow();
  });

  it("formata papel", () => {
    expect(formatUserRole("TECH_LEAD")).toBe("Tech Lead");
    expect(formatUserRole("DEVELOPER")).toBe("Desenvolvedor");
  });
});
