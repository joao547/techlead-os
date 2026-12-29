import { isIsoDate, isValidDateRange } from "@/lib/validators";
import {
  ACTIVITY_STATUSES,
  parseActivityCodeQuery,
  type ActivityStatusValue,
} from "@/lib/activities";

export type ActivityFiltersInput = {
  memberId?: string | null;
  status?: string | null;
  from?: string | null;
  to?: string | null;
  q?: string | null;
  overdue?: string | null;
  teamId?: string | null;
};

export type ParsedActivityFilters = {
  assigneeMemberId?: string;
  status?: ActivityStatusValue;
  from?: string;
  to?: string;
  q?: string;
  qActivityNumber?: number;
  overdue?: boolean;
  teamId?: string;
};

function clean(value?: string | null): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed ? trimmed : undefined;
}

export function parseActivityFilters(input: ActivityFiltersInput): ParsedActivityFilters {
  const assigneeMemberId = clean(input.memberId);
  const statusRaw = clean(input.status);
  const from = clean(input.from);
  const to = clean(input.to);
  const q = clean(input.q);
  const qActivityNumber = q ? parseActivityCodeQuery(q) : undefined;
  const overdue = clean(input.overdue) === "1" ? true : undefined;
  const teamId = clean(input.teamId);

  const status = ACTIVITY_STATUSES.includes(statusRaw as ActivityStatusValue)
    ? (statusRaw as ActivityStatusValue)
    : undefined;

  const validFrom = from && isIsoDate(from) ? from : undefined;
  const validTo = to && isIsoDate(to) ? to : undefined;
  const rangeInvalid = validFrom && validTo ? !isValidDateRange(validFrom, validTo) : false;

  return {
    assigneeMemberId,
    status,
    from: rangeInvalid ? undefined : validFrom,
    to: rangeInvalid ? undefined : validTo,
    q,
    qActivityNumber,
    overdue,
    teamId,
  };
}

export function buildActivityWhere(
  filters: ParsedActivityFilters,
  options?: { todayIso?: string },
) {
  const and: Record<string, unknown>[] = [];

  if (filters.assigneeMemberId) and.push({ assigneeMemberId: filters.assigneeMemberId });
  if (filters.status) and.push({ status: filters.status });
  if (filters.teamId) and.push({ assignee: { teamId: filters.teamId } });

  if (filters.from && filters.to) {
    // Overlap de intervalos: atividade cruza o período filtrado.
    and.push({ startDate: { lte: new Date(`${filters.to}T00:00:00.000Z`) } });
    and.push({ endDate: { gte: new Date(`${filters.from}T00:00:00.000Z`) } });
  } else if (filters.from) {
    and.push({ endDate: { gte: new Date(`${filters.from}T00:00:00.000Z`) } });
  } else if (filters.to) {
    and.push({ startDate: { lte: new Date(`${filters.to}T00:00:00.000Z`) } });
  }

  if (filters.overdue && options?.todayIso) {
    and.push({ endDate: { lt: new Date(`${options.todayIso}T00:00:00.000Z`) } });
    and.push({ status: { not: "DONE" } });
  }

  if (filters.q) {
    const or: Record<string, unknown>[] = [
      { title: { contains: filters.q, mode: "insensitive" } },
    ];
    if (filters.qActivityNumber !== undefined) {
      or.push({ activityNumber: filters.qActivityNumber });
    }
    and.push({ OR: or });
  }

  return and.length > 0 ? { AND: and } : {};
}
