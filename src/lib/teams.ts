import { z } from "zod";
import { normalizeRequiredText } from "@/lib/validators";

export const TEAM_STATUSES = ["ACTIVE", "INACTIVE"] as const;
export type TeamStatusValue = (typeof TEAM_STATUSES)[number];

export const teamInputSchema = z.object({
  name: z.string().trim().min(1, "Nome do time é obrigatório.").max(80, "Nome do time muito longo."),
  status: z.enum(TEAM_STATUSES).default("ACTIVE"),
});

export type TeamInput = z.infer<typeof teamInputSchema>;

export function parseTeamInput(input: unknown): TeamInput {
  const raw = (input && typeof input === "object" ? (input as Record<string, unknown>) : {}) as Record<string, unknown>;
  return teamInputSchema.parse({
    ...raw,
    name: normalizeRequiredText(raw.name),
  });
}

export function formatTeamStatus(status: TeamStatusValue): string {
  return status === "ACTIVE" ? "Ativo" : "Inativo";
}
