import { z } from "zod";
import { normalizeEmail, normalizeRequiredText } from "@/lib/validators";

export const USER_ROLES = ["TECH_LEAD", "DEVELOPER"] as const;
export type UserRoleValue = (typeof USER_ROLES)[number];

const emailSchema = z.string().trim().email("E-mail inválido.").transform((v) => normalizeEmail(v));
const passwordSchema = z.string().min(8, "A senha deve ter pelo menos 8 caracteres.");

function parseBool(value: unknown, defaultValue: boolean): boolean {
  if (value === undefined || value === null || value === "") return defaultValue;
  if (typeof value === "boolean") return value;
  if (value === "true" || value === "on" || value === "1") return true;
  if (value === "false" || value === "off" || value === "0") return false;
  return defaultValue;
}

export const createUserInputSchema = z.object({
  name: z.string().trim().min(1, "Nome é obrigatório.").max(120, "Nome muito longo."),
  email: emailSchema,
  role: z.enum(USER_ROLES),
  password: passwordSchema,
  isActive: z.boolean(),
});

export const updateUserInputSchema = z.object({
  name: z.string().trim().min(1, "Nome é obrigatório.").max(120, "Nome muito longo."),
  email: emailSchema,
  role: z.enum(USER_ROLES),
  isActive: z.boolean(),
  password: z.union([z.literal(""), passwordSchema]).optional(),
});

export type CreateUserInput = z.infer<typeof createUserInputSchema>;
export type UpdateUserInput = z.infer<typeof updateUserInputSchema>;

export function parseCreateUserInput(input: unknown): CreateUserInput {
  const raw = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  return createUserInputSchema.parse({
    name: normalizeRequiredText(raw.name),
    email: typeof raw.email === "string" ? raw.email : raw.email,
    role: raw.role,
    password: typeof raw.password === "string" ? raw.password : raw.password,
    isActive: parseBool(raw.isActive, true),
  });
}

export function parseUpdateUserInput(input: unknown): UpdateUserInput {
  const raw = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  return updateUserInputSchema.parse({
    name: normalizeRequiredText(raw.name),
    email: typeof raw.email === "string" ? raw.email : raw.email,
    role: raw.role,
    isActive: parseBool(raw.isActive, false),
    password: typeof raw.password === "string" ? raw.password : "",
  });
}

export function formatUserRole(role: UserRoleValue): string {
  return role === "TECH_LEAD" ? "Tech Lead" : "Desenvolvedor";
}
