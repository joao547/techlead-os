import { z } from "zod";
import { normalizeRequiredText } from "@/lib/validators";

export const createImpedimentInputSchema = z.object({
  reason: z.string().trim().min(1, "A justificativa do impedimento é obrigatória.").max(1000, "Justificativa muito longa."),
});

export const resolveImpedimentInputSchema = z.object({
  resolution: z.string().trim().min(1, "Informe como o impedimenão foi resolvido.").max(1000, "Texto de resolução muito longo."),
});

export function parseCreateImpedimentInput(input: unknown) {
  const raw = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  return createImpedimentInputSchema.parse({ reason: normalizeRequiredText(raw.reason) });
}

export function parseResolveImpedimentInput(input: unknown) {
  const raw = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  return resolveImpedimentInputSchema.parse({ resolution: normalizeRequiredText(raw.resolution) });
}
