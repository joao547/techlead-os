export const AVAILABILITY_RISK_DAYS_KEY = "availability_risk_days";
export const DEFAULT_AVAILABILITY_RISK_DAYS = 3;

export const TEAM_MEMBER_STATUSES = ["ACTIVE", "INACTIVE"] as const;
export type TeamMemberStatusValue = (typeof TEAM_MEMBER_STATUSES)[number];

export function isValidDateRange(startDate: string, endDate: string): boolean {
  if (!isIsoDate(startDate) || !isIsoDate(endDate)) return false;
  return startDate <= endDate;
}

export function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return (
    date.getUTCFullYear() === y &&
    date.getUTCMonth() === m - 1 &&
    date.getUTCDate() === d
  );
}

export function parseAvailabilityRiskDays(value: unknown): number {
  if (typeof value !== "number" || !Number.isInteger(value) || value < 0) {
    throw new Error("availability_risk_days must be an integer >= 0");
  }
  return value;
}

export function parseAvailabilityRiskDaysInput(value: unknown): number {
  const normalized = typeof value === "string" ? value.trim() : value;
  if (normalized === "") {
    throw new Error("availability_risk_days must be an integer >= 0");
  }
  const parsed = typeof normalized === "number" ? normalized : Number(normalized);
  return parseAvailabilityRiskDays(parsed);
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function normalizeRequiredText(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.trim().replace(/\s+/g, " ");
}

export function isTeamMemberStatus(value: unknown): value is TeamMemberStatusValue {
  return typeof value === "string" && (TEAM_MEMBER_STATUSES as readonly string[]).includes(value);
}

export function parseHourBalanceInput(value: unknown): number {
  const normalized = typeof value === "string" ? value.trim().replace(",", ".") : value;
  if (normalized === "" || normalized === null || normalized === undefined) {
    throw new Error("Saldo de horas inválido.");
  }
  const parsed = typeof normalized === "number" ? normalized : Number(normalized);
  if (!Number.isFinite(parsed) || Math.abs(parsed) > 9999.99) {
    throw new Error("Saldo de horas inválido.");
  }
  return Math.round(parsed * 100) / 100;
}

export function parseHoursDeductedInput(value: unknown): number | null {
  const normalized = typeof value === "string" ? value.trim().replace(",", ".") : value;
  if (normalized === "" || normalized === null || normalized === undefined) return null;
  const parsed = typeof normalized === "number" ? normalized : Number(normalized);
  if (!Number.isFinite(parsed) || parsed <= 0 || parsed > 999.99) {
    throw new Error("Horas a descontar inválidas.");
  }
  return Math.round(parsed * 100) / 100;
}

