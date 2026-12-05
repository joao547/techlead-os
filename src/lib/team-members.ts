import { z } from "zod";
import { normalizeRequiredText, TEAM_MEMBER_STATUSES } from "@/lib/validators";

export const teamMemberInputSchema = z.object({
  name: z.string().trim().min(1, "Nome é obrigatório.").max(120, "Nome muito longo."),
  roleTitle: z
    .string()
    .trim()
    .min(1, "Função é obrigatória.")
    .max(120, "Função muito longa."),
  status: z.enum(TEAM_MEMBER_STATUSES).default("ACTIVE"),
});

export type TeamMemberInput = z.infer<typeof teamMemberInputSchema>;

export function parseTeamMemberInput(input: unknown): TeamMemberInput {
  const normalized =
    input && typeof input === "object"
      ? {
          ...(input as Record<string, unknown>),
          name: normalizeRequiredText((input as Record<string, unknown>).name),
          roleTitle: normalizeRequiredText((input as Record<string, unknown>).roleTitle),
        }
      : input;

  return teamMemberInputSchema.parse(normalized);
}

export function formatTeamMemberStatus(status: (typeof TEAM_MEMBER_STATUSES)[number]): string {
  return status === "ACTIVE" ? "Ativo" : "Inativo";
}
