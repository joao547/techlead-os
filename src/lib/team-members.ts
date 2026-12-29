import { z } from "zod";
import { normalizeRequiredText, TEAM_MEMBER_STATUSES } from "@/lib/validators";

const optionalTeamIdSchema = z.preprocess(
  (v) => (typeof v === "string" && v.trim() === "" ? null : v),
  z.string().uuid("Time inválido.").nullable().optional(),
);

export const teamMemberInputSchema = z.object({
  name: z.string().trim().min(1, "Nome é obrigatório.").max(120, "Nome muito longo."),
  roleTitle: z
    .string()
    .trim()
    .min(1, "Função é obrigatória.")
    .max(120, "Função muito longa."),
  status: z.enum(TEAM_MEMBER_STATUSES).default("ACTIVE"),
  hourBalance: z.number().finite().min(-9999.99).max(9999.99),
  teamId: optionalTeamIdSchema,
});

export type TeamMemberInput = z.infer<typeof teamMemberInputSchema>;

function parseHourBalance(value: unknown): number {
  const normalized = typeof value === "string" ? value.trim().replace(",", ".") : value;
  if (normalized === "" || normalized === null || normalized === undefined) return 0;
  const n = typeof normalized === "number" ? normalized : Number(normalized);
  if (!Number.isFinite(n) || Math.abs(n) > 9999.99) {
    throw new z.ZodError([{ code: "custom", path: ["hourBalance"], message: "Saldo de horas inválido." }]);
  }
  return Math.round(n * 100) / 100;
}

export function parseTeamMemberInput(input: unknown): TeamMemberInput {
  const raw = (input && typeof input === "object" ? (input as Record<string, unknown>) : {}) as Record<string, unknown>;
  const normalized = {
    ...raw,
    name: normalizeRequiredText(raw.name),
    roleTitle: normalizeRequiredText(raw.roleTitle),
    hourBalance: parseHourBalance(raw.hourBalance),
    teamId: typeof raw.teamId === "string" ? raw.teamId.trim() : raw.teamId,
  };

  return teamMemberInputSchema.parse(normalized);
}

export function formatTeamMemberStatus(status: (typeof TEAM_MEMBER_STATUSES)[number]): string {
  return status === "ACTIVE" ? "Ativo" : "Inativo";
}

export function formatHourBalance(hours: number): string {
  const sign = hours < 0 ? "-" : "";
  const abs = Math.abs(hours);
  const whole = Math.floor(abs);
  const minutes = Math.round((abs - whole) * 60);
  const normalizedWhole = minutes === 60 ? whole + 1 : whole;
  const normalizedMinutes = minutes === 60 ? 0 : minutes;
  return `${sign}${normalizedWhole}h${String(normalizedMinutes).padStart(2, "0")}m`;
}
