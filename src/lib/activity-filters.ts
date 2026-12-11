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
};

export type ParsedActivityFilters = {
  assigneeMemberId?: string;
  status?: ActivityStatusValue;
  from?: string;
  to?: string;
  q?: string;
  qActivityNumber?: number;
  overdue?: boolean;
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

  const status = ACTIVITY_STATUSES.includes(statusRaw as ActivityStatusValue)
    ? (statusRaw as ActivityStatusValue)
    : undefined;

  const validFrom = from && isIsoDate(from) ? from : undefined;
  const validTo = to && isIsoDate(to) ? to : undefined;

  if (validFrom && validTo && !isValidDateRange(validFrom, validTo)) {
    return { assigneeMemberId, status, from: validFrom, q, qActivityNumber, overdue }; // ignora "to" inválido em combinação
  }

  return { assigneeMemberId, status, from: validFrom, to: validTo, q, qActivityNumber, overdue };
}

export function buildActivityWhere(
  filters: ParsedActivityFilters,
  options?: { todayIso?: string },
) {
  const and: Array<Record<string, unknown>> = [];

  if (filters.assigneeMemberId) {
    and.push({ assigneeMemberId: filters.assigneeMemberId });
  }
  if (filters.status) {
    and.push({ status: filters.status });
  }

  // Overlap entre período da atividade e filtro
  if (filters.from) {
    and.push({ endDate: { gte: new Date(`${filters.from}T00:00:00.000Z`) } });
  }
  if (filters.to) {
    and.push({ startDate: { lte: new Date(`${filters.to}T00:00:00.000Z`) } });
  }

  if (filters.q) {
    const or: Array<Record<string, unknown>> = [
      { title: { contains: filters.q, mode: "insensitive" } },
    ];
    if (filters.qActivityNumber) {
      or.push({ activityNumber: filters.qActivityNumber });
    }
    and.push({ OR: or });
  }

  if (filters.overdue && options?.todayIso) {
    and.push({ endDate: { lt: new Date(`${options.todayIso}T00:00:00.000Z`) } });
    and.push({ status: { not: "DONE" } });
  }

  return and.length > 0 ? { AND: and } : {};
}
