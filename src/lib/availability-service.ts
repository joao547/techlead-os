import { prisma } from "@/lib/prisma";
import {
  evaluateAvailabilityConflicts,
  type EvaluateAvailabilityConflictsResult,
  type UnavailabilityForConflict,
} from "@/lib/availability-conflicts";
import {
  AVAILABILITY_RISK_DAYS_KEY,
  DEFAULT_AVAILABILITY_RISK_DAYS,
  parseAvailabilityRiskDays,
  parseAvailabilityRiskDaysInput,
} from "@/lib/validators";

export interface EvaluateActivityAssignmentConflictsInput {
  assigneeMemberId: string;
  activityStartDate: string; // YYYY-MM-DD
  activityEndDate: string; // YYYY-MM-DD
  activityId?: string;
}

export async function getAvailabilityRiskDays(): Promise<number> {
  const setting = await prisma.appSetting.findUnique({
    where: { key: AVAILABILITY_RISK_DAYS_KEY },
    select: { valueInt: true },
  });

  if (!setting || setting.valueInt == null) {
    return DEFAULT_AVAILABILITY_RISK_DAYS;
  }

  return parseAvailabilityRiskDays(setting.valueInt);
}

export async function updateAvailabilityRiskDays(
  value: unknown,
  updatedByUserId?: string | null,
): Promise<number> {
  const riskDays = parseAvailabilityRiskDaysInput(value);

  await prisma.appSetting.upsert({
    where: { key: AVAILABILITY_RISK_DAYS_KEY },
    update: {
      valueInt: riskDays,
      updatedByUserId: updatedByUserId ?? null,
    },
    create: {
      key: AVAILABILITY_RISK_DAYS_KEY,
      valueInt: riskDays,
      updatedByUserId: updatedByUserId ?? null,
    },
  });

  return riskDays;
}

export async function evaluateActivityAssignmentConflicts(
  input: EvaluateActivityAssignmentConflictsInput,
): Promise<EvaluateAvailabilityConflictsResult> {
  const [assignee, unavailabilities, riskDays] = await Promise.all([
    prisma.teamMember.findUnique({
      where: { id: input.assigneeMemberId },
      select: { id: true, name: true },
    }),
    prisma.memberUnavailability.findMany({
      where: { teamMemberId: input.assigneeMemberId },
      orderBy: [{ startDate: "asc" }, { endDate: "asc" }],
      select: { id: true, type: true, startDate: true, endDate: true },
    }),
    getAvailabilityRiskDays(),
  ]);

  if (!assignee) {
    throw new Error("Responsável não encontrado.");
  }

  return evaluateAvailabilityConflicts({
    assigneeMemberId: assignee.id,
    assigneeName: assignee.name,
    activityStartDate: input.activityStartDate,
    activityEndDate: input.activityEndDate,
    activityId: input.activityId,
    riskDays,
    unavailabilities: unavailabilities.map(toConflictUnavailability),
  });
}

function toConflictUnavailability(item: {
  id: string;
  type: "DAY_OFF" | "VACATION";
  startDate: Date;
  endDate: Date;
}): UnavailabilityForConflict {
  return {
    id: item.id,
    type: item.type,
    startDate: formatDateIsoUtc(item.startDate),
    endDate: formatDateIsoUtc(item.endDate),
  };
}

function formatDateIsoUtc(date: Date): string {
  return date.toISOString().slice(0, 10);
}
