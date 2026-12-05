import { isValidDateRange, parseAvailabilityRiskDays } from "@/lib/validators";

export type AvailabilityWarningType = "DIRECT_CONFLICT" | "NEAR_END_RISK";
export type UnavailabilityType = "DAY_OFF" | "VACATION";

export interface UnavailabilityForConflict {
  id: string;
  type: UnavailabilityType;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
}

export interface EvaluateAvailabilityConflictsInput {
  assigneeMemberId: string;
  assigneeName: string;
  activityStartDate: string; // YYYY-MM-DD
  activityEndDate: string; // YYYY-MM-DD
  activityId?: string;
  riskDays: number;
  unavailabilities: UnavailabilityForConflict[];
}

export interface AvailabilityWarning {
  type: AvailabilityWarningType;
  severity: "warning";
  message: string;
  assigneeMemberId: string;
  assigneeName: string;
  unavailabilityId: string;
  unavailabilityType: UnavailabilityType;
  unavailabilityStartDate: string;
  unavailabilityEndDate: string;
  activityStartDate: string;
  activityEndDate: string;
  gapDays: number | null;
}

export interface EvaluateAvailabilityConflictsResult {
  hasWarnings: boolean;
  riskDays: number;
  warnings: AvailabilityWarning[];
}

export function evaluateAvailabilityConflicts(
  input: EvaluateAvailabilityConflictsInput,
): EvaluateAvailabilityConflictsResult {
  if (!isValidDateRange(input.activityStartDate, input.activityEndDate)) {
    throw new Error("Período da atividade inválido.");
  }

  const riskDays = parseAvailabilityRiskDays(input.riskDays);
  const activityStart = toUtcDay(input.activityStartDate);
  const activityEnd = toUtcDay(input.activityEndDate);

  const warnings: AvailabilityWarning[] = [];

  for (const unavailability of input.unavailabilities) {
    if (!isValidDateRange(unavailability.startDate, unavailability.endDate)) {
      throw new Error("Período de indisponibilidade inválido.");
    }

    const unavailabilityStart = toUtcDay(unavailability.startDate);
    const unavailabilityEnd = toUtcDay(unavailability.endDate);

    const hasDirectConflict = activityStart <= unavailabilityEnd && activityEnd >= unavailabilityStart;
    if (hasDirectConflict) {
      warnings.push({
        type: "DIRECT_CONFLICT",
        severity: "warning",
        message: buildDirectConflictMessage(unavailability.type),
        assigneeMemberId: input.assigneeMemberId,
        assigneeName: input.assigneeName,
        unavailabilityId: unavailability.id,
        unavailabilityType: unavailability.type,
        unavailabilityStartDate: unavailability.startDate,
        unavailabilityEndDate: unavailability.endDate,
        activityStartDate: input.activityStartDate,
        activityEndDate: input.activityEndDate,
        gapDays: null,
      });
      continue;
    }

    const gapDays = unavailabilityStart - activityEnd;
    if (gapDays >= 0 && gapDays <= riskDays) {
      warnings.push({
        type: "NEAR_END_RISK",
        severity: "warning",
        message: buildNearRiskMessage(unavailability.type, gapDays),
        assigneeMemberId: input.assigneeMemberId,
        assigneeName: input.assigneeName,
        unavailabilityId: unavailability.id,
        unavailabilityType: unavailability.type,
        unavailabilityStartDate: unavailability.startDate,
        unavailabilityEndDate: unavailability.endDate,
        activityStartDate: input.activityStartDate,
        activityEndDate: input.activityEndDate,
        gapDays,
      });
    }
  }

  warnings.sort(compareWarnings);

  return {
    hasWarnings: warnings.length > 0,
    riskDays,
    warnings,
  };
}

function toUtcDay(dateIso: string): number {
  const [year, month, day] = dateIso.split("-").map(Number);
  return Math.floor(Date.UTC(year, month - 1, day) / 86_400_000);
}

function buildDirectConflictMessage(type: UnavailabilityType): string {
  if (type === "VACATION") {
    return "A atividade conflita com férias da pessoa.";
  }
  return "A atividade conflita com uma folga da pessoa.";
}

function buildNearRiskMessage(type: UnavailabilityType, gapDays: number): string {
  const label = type === "VACATION" ? "férias" : "uma folga";
  return `A atividade termina ${gapDays} dia(s) antes do início de ${label}.`;
}

function compareWarnings(a: AvailabilityWarning, b: AvailabilityWarning): number {
  const typeOrder = warningTypeOrder(a.type) - warningTypeOrder(b.type);
  if (typeOrder !== 0) return typeOrder;
  if (a.unavailabilityStartDate !== b.unavailabilityStartDate) {
    return a.unavailabilityStartDate.localeCompare(b.unavailabilityStartDate);
  }
  if (a.unavailabilityEndDate !== b.unavailabilityEndDate) {
    return a.unavailabilityEndDate.localeCompare(b.unavailabilityEndDate);
  }
  return a.unavailabilityId.localeCompare(b.unavailabilityId);
}

function warningTypeOrder(type: AvailabilityWarningType): number {
  return type === "DIRECT_CONFLICT" ? 0 : 1;
}
