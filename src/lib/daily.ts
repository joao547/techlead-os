import { z } from "zod";
import { isIsoDate, normalizeRequiredText } from "@/lib/validators";

export const DAILY_VIEWS = ["day", "person"] as const;
export type DailyViewValue = (typeof DAILY_VIEWS)[number];

export function isBusinessDay(dateIso: string): boolean {
  if (!isIsoDate(dateIso)) return false;
  const [y, m, d] = dateIso.split("-").map(Number);
  const day = new Date(Date.UTC(y, m - 1, d)).getUTCDay(); // 0 Sun ... 6 Sat
  return day >= 1 && day <= 5;
}

export function toDateOnlyUtc(dateIso: string): Date {
  return new Date(`${dateIso}T00:00:00.000Z`);
}

export function formatDateBr(date: Date): string {
  return new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC" }).format(date);
}

export function formatDateTimeBr(date: Date): string {
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function getBusinessWeekRange(dateIso: string): { start: string; end: string; businessDays: string[] } {
  // dateIso must be valid ISO date
  const [y, m, d] = dateIso.split("-").map(Number);
  const base = new Date(Date.UTC(y, m - 1, d));
  const weekday = base.getUTCDay(); // 0 Sun..6 Sat
  const diffToMonday = weekday === 0 ? -6 : 1 - weekday;
  const monday = new Date(base);
  monday.setUTCDate(base.getUTCDate() + diffToMonday);
  const businessDays: string[] = [];
  for (let i = 0; i < 5; i++) {
    const day = new Date(monday);
    day.setUTCDate(monday.getUTCDate() + i);
    businessDays.push(day.toISOString().slice(0, 10));
  }
  return { start: businessDays[0], end: businessDays[4], businessDays };
}

export function countBusinessDaysUpTo(dateIso: string): number {
  const { businessDays } = getBusinessWeekRange(dateIso);
  const idx = businessDays.indexOf(dateIso);
  if (idx >= 0) return idx + 1;
  // if weekend, count all 5 if after friday, else 0
  const [y, m, d] = dateIso.split("-").map(Number);
  const weekday = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  if (weekday === 6 || weekday === 0) return 5;
  return 5;
}

export const dailyEntryInputSchema = z.object({
  teamMemberId: z.string().uuid("Pessoa inválida."),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida.").refine((v) => isIsoDate(v), "Data inválida.").refine((v) => isBusinessDay(v), "A daily só pode ser registrada em dia útil (segunda a sexta)."),
  yesterday: z.string().trim().min(1, "Informe o que foi feito ontem.").max(2000, "Texto muito longo."),
  today: z.string().trim().min(1, "Informe o que será feito hoje.").max(2000, "Texto muito longo."),
  impediments: z.string().trim().max(2000, "Texto muito longo.").optional().or(z.literal("")),
  notes: z.string().trim().max(2000, "Texto muito longo.").optional().or(z.literal("")),
});

export type DailyEntryInput = z.infer<typeof dailyEntryInputSchema>;

export function parseDailyEntryInput(input: unknown): DailyEntryInput {
  const raw = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  return dailyEntryInputSchema.parse({
    teamMemberId: typeof raw.teamMemberId === "string" ? raw.teamMemberId.trim() : raw.teamMemberId,
    date: typeof raw.date === "string" ? raw.date.trim() : raw.date,
    yesterday: normalizeRequiredText(raw.yesterday),
    today: normalizeRequiredText(raw.today),
    impediments: normalizeRequiredText(raw.impediments),
    notes: normalizeRequiredText(raw.notes),
  });
}

export function hasImpedimentText(value: string | null | undefined): boolean {
  return Boolean(value && value.trim().length > 0);
}
