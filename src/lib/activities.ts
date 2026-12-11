import { z } from "zod";
import { isValidDateRange, normalizeRequiredText } from "@/lib/validators";

export const ACTIVITY_STATUSES = ["PLANNED", "IN_PROGRESS", "BLOCKED", "DONE"] as const;
export type ActivityStatusValue = (typeof ACTIVITY_STATUSES)[number];

export function formatActivityCode(activityNumber: number): string {
  return `TL-${activityNumber}`;
}

const ACTIVITY_CODE_QUERY_PATTERN = /^(?:tl-?)?(\d+)$/i;

export function parseActivityCodeQuery(value: string): number | undefined {
  if (typeof value !== "string") return undefined;
  const match = ACTIVITY_CODE_QUERY_PATTERN.exec(value.trim());
  if (!match) return undefined;
  const activityNumber = Number(match[1]);
  return Number.isSafeInteger(activityNumber) && activityNumber > 0 ? activityNumber : undefined;
}

export const activityInputSchema = z
  .object({
    title: z.string().trim().min(1, "Título é obrigatório.").max(160, "Título muito longo."),
    description: z
      .string()
      .trim()
      .max(2000, "Observação muito longa.")
      .optional()
      .or(z.literal("")),
    assigneeMemberId: z.string().uuid("Responsável inválido."),
    startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data de início inválida."),
    endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data de fim inválida."),
    status: z.enum(ACTIVITY_STATUSES),
  })
  .superRefine((value, ctx) => {
    if (!isValidDateRange(value.startDate, value.endDate)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["endDate"],
        message: "A data de fim deve ser igual ou posterior à data de início.",
      });
    }
  });

export type ActivityInput = z.infer<typeof activityInputSchema>;

export function parseActivityInput(input: unknown): ActivityInput {
  const raw = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  return activityInputSchema.parse({
    title: normalizeRequiredText(raw.title),
    description: normalizeRequiredText(raw.description),
    assigneeMemberId:
      typeof raw.assigneeMemberId === "string" ? raw.assigneeMemberId.trim() : raw.assigneeMemberId,
    startDate: typeof raw.startDate === "string" ? raw.startDate.trim() : raw.startDate,
    endDate: typeof raw.endDate === "string" ? raw.endDate.trim() : raw.endDate,
    status: raw.status,
  });
}

export function formatActivityStatus(status: ActivityStatusValue): string {
  switch (status) {
    case "PLANNED":
      return "A fazer";
    case "IN_PROGRESS":
      return "Em progresso";
    case "BLOCKED":
      return "Bloqueado";
    case "DONE":
      return "Concluído";
  }
}

export function toDateOnlyUtc(dateIso: string): Date {
  return new Date(`${dateIso}T00:00:00.000Z`);
}

export function formatDateBr(date: Date): string {
  return new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC" }).format(date);
}
