import { z } from "zod";
import { isValidDateRange, normalizeRequiredText } from "@/lib/validators";

export const UNAVAILABILITY_TYPES = ["DAY_OFF", "VACATION"] as const;
export type UnavailabilityTypeValue = (typeof UNAVAILABILITY_TYPES)[number];

export const unavailabilityInputSchema = z
  .object({
    teamMemberId: z.string().uuid("Pessoa inválida."),
    type: z.enum(UNAVAILABILITY_TYPES),
    startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data de início inválida."),
    endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data de fim inválida."),
    note: z.string().trim().max(500, "Observação muito longa.").optional().or(z.literal("")),
    hoursDeducted: z.number().positive("Horas a descontar inválidas.").max(999.99, "Horas a descontar inválidas.").nullable(),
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

export type UnavailabilityInput = z.infer<typeof unavailabilityInputSchema>;

function parseHoursDeducted(value: unknown): number | null {
  const normalized = typeof value === "string" ? value.trim().replace(",", ".") : value;
  if (normalized === "" || normalized === null || normalized === undefined) return null;
  const n = typeof normalized === "number" ? normalized : Number(normalized);
  if (!Number.isFinite(n) || n <= 0 || n > 999.99) {
    throw new z.ZodError([{ code: "custom", path: ["hoursDeducted"], message: "Informe um valor válido de horas (maior que 0)." }]);
  }
  return Math.round(n * 100) / 100;
}

export function parseUnavailabilityInput(input: unknown): UnavailabilityInput {
  const raw = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const note = normalizeRequiredText(raw.note);
  return unavailabilityInputSchema.parse({
    teamMemberId: typeof raw.teamMemberId === "string" ? raw.teamMemberId.trim() : raw.teamMemberId,
    type: raw.type,
    startDate: typeof raw.startDate === "string" ? raw.startDate.trim() : raw.startDate,
    endDate: typeof raw.endDate === "string" ? raw.endDate.trim() : raw.endDate,
    note,
    hoursDeducted: parseHoursDeducted(raw.hoursDeducted),
  });
}

export function formatUnavailabilityType(type: UnavailabilityTypeValue): string {
  return type === "DAY_OFF" ? "Folga" : "Férias";
}

export function toDateOnlyUtc(dateIso: string): Date {
  return new Date(`${dateIso}T00:00:00.000Z`);
}

export function formatDateBr(date: Date): string {
  return new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC" }).format(date);
}
