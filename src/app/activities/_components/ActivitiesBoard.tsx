"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, Pencil, TriangleAlert, UserRound } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { formatActivityCode, formatActivityStatus, formatDateBr, type ActivityStatusValue } from "@/lib/activities";
import { withTeamContext } from "@/lib/team-context";
import {
  assignActivityAction,
  previewActivityAssignmentConflictsAction,
  updateActivityStatusAction,
} from "@/app/activities/actions";
import type { AvailabilityWarning } from "@/lib/availability-conflicts";

export type BoardActivity = {
  id: string;
  activityNumber: number;
  title: string;
  description: string | null;
  status: ActivityStatusValue;
  startDate: string; // ISO
  endDate: string; // ISO
  assigneeMemberId: string;
  assigneeName: string;
  hasDirectConflict: boolean;
  hasNearRisk: boolean;
  warningsCount: number;
};

export type BoardMemberOption = {
  id: string;
  name: string;
  status: "ACTIVE" | "INACTIVE";
};

const COLUMNS: Array<{ status: ActivityStatusValue; title: string }> = [
  { status: "PLANNED", title: "A fazer" },
  { status: "IN_PROGRESS", title: "Em progresso" },
  { status: "BLOCKED", title: "Bloqueado" },
  { status: "DONE", title: "Concluído" },
];

function statusBadgeVariant(status: ActivityStatusValue) {
  switch (status) {
    case "DONE":
      return "success" as const;
    case "IN_PROGRESS":
      return "default" as const;
    case "BLOCKED":
      return "warning" as const;
    default:
      return "secondary" as const;
  }
}

function toDateInput(iso: string) {
  return iso.slice(0, 10);
}

function formatDateBrFromIso(isoDate: string) {
  const [y, m, d] = isoDate.split("-");
  if (!y || !m || !d) return isoDate;
  return `${d}/${m}/${y}`;
}

function toUtcDayFromIso(iso: string): number {
  const d = new Date(iso);
  return Math.floor(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) / 86_400_000);
}

function relativeDueLabelFromIso(iso: string): string {
  const today = toUtcDayFromIso(new Date().toISOString());
  const due = toUtcDayFromIso(iso);
  const diff = due - today;
  if (diff < 0) return `Atrasada há ${Math.abs(diff)} dia(s)`;
  if (diff === 0) return "Vence hoje";
  if (diff === 1) return "Vence amanhã";
  return `Em ${diff} dia(s)`;
}

function isActivityOverdue(activity: BoardActivity): boolean {
  if (activity.status === "DONE") return false;
  const today = toUtcDayFromIso(new Date().toISOString());
  return toUtcDayFromIso(activity.endDate) < today;
}

type AssignmentModalProps = {
  activity: BoardActivity;
  members: BoardMemberOption[];
  onClose: () => void;
  onSaved: (update: { activityId: string; assigneeMemberId: string; assigneeName: string; startDate: string; endDate: string }) => void;
};

function AssignmentModal({ activity, members, onClose, onSaved }: AssignmentModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const firstFieldRef = useRef<HTMLSelectElement>(null);
  const [assigneeMemberId, setAssigneeMemberId] = useState(activity.assigneeMemberId);
  const [startDate, setStartDate] = useState(toDateInput(activity.startDate));
  const [endDate, setEndDate] = useState(toDateInput(activity.endDate));
  const [warnings, setWarnings] = useState<AvailabilityWarning[]>([]);
  const [riskDays, setRiskDays] = useState<number | undefined>(undefined);
  const [checked, setChecked] = useState(false);
  const [confirmRequired, setConfirmRequired] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<"assigneeMemberId" | "startDate" | "endDate", string>>>({});
  const [isChecking, setIsChecking] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    firstFieldRef.current?.focus();
  }, []);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === "Tab") {
        const root = dialogRef.current;
        if (!root) return;
        const focusables = Array.from(
          root.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
          ),
        ).filter((el) => !el.hasAttribute("disabled"));
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  function resetWarnings() {
    setWarnings([]);
    setRiskDays(undefined);
    setChecked(false);
    setConfirmRequired(false);
  }

  async function handleCheckConflicts() {
    setIsChecking(true);
    setMessage(null);
    setFieldErrors({});
    try {
      const result = await previewActivityAssignmentConflictsAction({
        activityId: activity.id,
        assigneeMemberId,
        startDate,
        endDate,
      });
      if (!result.ok) {
        setFieldErrors(result.fieldErrors ?? {});
        setMessage(result.message ?? "Não foi possível verificar conflitos.");
        setWarnings([]);
        setConfirmRequired(false);
        return;
      }
      setWarnings(result.warnings ?? []);
      setRiskDays(result.riskDays);
      setConfirmRequired(result.requiresConfirmation === true);
      setChecked(false);
      if ((result.warnings?.length ?? 0) === 0) {
        setMessage("Nenhum conflito ou risco de indisponibilidade encontrado.");
      } else {
        setMessage(null);
      }
    } finally {
      setIsChecking(false);
    }
  }

  async function handleSave() {
    setIsSaving(true);
    setMessage(null);
    setFieldErrors({});
    try {
      const result = await assignActivityAction({
        activityId: activity.id,
        assigneeMemberId,
        startDate,
        endDate,
        confirmWarnings: checked,
      });
      if (!result.ok) {
        setFieldErrors(result.fieldErrors ?? {});
        setWarnings(result.warnings ?? warnings);
        setRiskDays(result.riskDays ?? riskDays);
        setConfirmRequired(result.requiresConfirmation === true || (result.warnings?.length ?? 0) > 0);
        setMessage(result.message ?? "Não foi possível salvar a atribuição.");
        return;
      }
      const memberName = members.find((m) => m.id === assigneeMemberId)?.name ?? activity.assigneeName;
      onSaved({
        activityId: activity.id,
        assigneeMemberId,
        assigneeName: memberName,
        startDate: new Date(`${startDate}T00:00:00.000Z`).toISOString(),
        endDate: new Date(`${endDate}T00:00:00.000Z`).toISOString(),
      });
    } finally {
      setIsSaving(false);
    }
  }

  const hasWarnings = warnings.length > 0;
  const canSave = !isSaving && !isChecking && (!confirmRequired || checked) && assigneeMemberId && startDate && endDate;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="presentation">
      <button type="button" className="absolute inset-0 bg-on-surface/30" aria-label="Fechar modal" onClick={onClose} tabIndex={-1} />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="assign-modal-title"
        className="relative z-10 w-full max-w-xl rounded-lg border border-outline-variant bg-surface-container-lowest p-6 shadow-sm"
      >
        <div className="space-y-1">
          <p className="font-mono text-[12px] text-on-surface-variant tabular-nums">{formatActivityCode(activity.activityNumber)}</p>
          <h2 id="assign-modal-title" className="font-display text-[22px] font-semibold leading-7 tracking-[-0.1px] text-on-surface">
            Atribuir atividade
          </h2>
          <p className="text-[13px] leading-5 text-on-surface-variant">
            {activity.title} · Responsável atual: <span className="font-semibold text-on-surface">{activity.assigneeName}</span>
          </p>
        </div>

        <div className="mt-5 space-y-4">
          <div className="space-y-2">
            <Label htmlFor="assign-member">Responsável</Label>
            <Select
              ref={firstFieldRef}
              id="assign-member"
              value={assigneeMemberId}
              onChange={(e) => {
                setAssigneeMemberId(e.target.value);
                resetWarnings();
                setMessage(null);
              }}
            >
              <option value="">Selecione...</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}{m.status === "INACTIVE" ? " (Inativo)" : ""}
                </option>
              ))}
            </Select>
            {fieldErrors.assigneeMemberId ? <p className="text-[13px] text-error">{fieldErrors.assigneeMemberId}</p> : null}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="assign-start">Início</Label>
              <Input
                id="assign-start"
                type="date"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  resetWarnings();
                  setMessage(null);
                }}
                className="font-mono text-[13px]"
              />
              {fieldErrors.startDate ? <p className="text-[13px] text-error">{fieldErrors.startDate}</p> : null}
            </div>
            <div className="space-y-2">
              <Label htmlFor="assign-end">Fim</Label>
              <Input
                id="assign-end"
                type="date"
                value={endDate}
                onChange={(e) => {
                  setEndDate(e.target.value);
                  resetWarnings();
                  setMessage(null);
                }}
                className="font-mono text-[13px]"
              />
              {fieldErrors.endDate ? <p className="text-[13px] text-error">{fieldErrors.endDate}</p> : null}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Button type="button" variant="outline" onClick={handleCheckConflicts} disabled={isChecking || isSaving || !assigneeMemberId || !startDate || !endDate}>
              {isChecking ? "Verificando..." : "Verificar conflitos"}
            </Button>
            <p className="text-[12px] text-on-surface-variant">A verificação usa o motor de conflito no servidor.</p>
          </div>

          {hasWarnings ? (
            <div className="space-y-3 rounded-md border border-warning/40 bg-warning-container px-4 py-4" role="status" aria-live="polite">
              <div className="flex items-start gap-2">
                <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-on-warning-container" aria-hidden="true" />
                <div>
                  <p className="text-[14px] font-semibold text-on-warning-container">Conflito de agenda identificado</p>
                  <p className="mt-1 text-[13px] text-on-warning-container/90">
                    Este alerta não bloqueia o salvamento. Você pode cancelar ou confirmar a atribuição mesmo assim.
                    {typeof riskDays === "number" ? ` (limite de risco: ${riskDays} dia(s))` : ""}
                  </p>
                </div>
              </div>
              <ul className="space-y-2 pl-6 text-[13px] leading-5 text-on-warning-container">
                {warnings.map((warning) => (
                  <li key={`${warning.unavailabilityId}-${warning.type}`} className="list-disc">
                    <span className="font-semibold">{warning.type === "DIRECT_CONFLICT" ? "Conflito direto" : "Risco próximo"}:</span>{" "}
                    {warning.message}{" "}
                    <span className="font-mono text-[12px] text-on-warning-container/90">
                      ({warning.unavailabilityType === "VACATION" ? "Férias" : "Folga"}: {formatDateBrFromIso(warning.unavailabilityStartDate)} a {formatDateBrFromIso(warning.unavailabilityEndDate)})
                    </span>
                  </li>
                ))}
              </ul>
              <label className="flex items-start gap-3 rounded-md border border-warning/30 bg-surface-container-lowest/70 px-3 py-2.5 text-[13px] text-on-warning-container">
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={(e) => setChecked(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-warning/50 accent-primary"
                />
                <span>Confirmo que quero atribuir mesmo com os alertas acima.</span>
              </label>
            </div>
          ) : null}

          {message ? (
            <div className={`rounded-md border px-4 py-3 text-[13px] ${hasWarnings || fieldErrors.assigneeMemberId || fieldErrors.startDate || fieldErrors.endDate ? "border-error/30 bg-error-container text-on-error-container" : "border-success/30 bg-success-container text-on-success-container"}`} role="status" aria-live="polite">
              {message}
            </div>
          ) : null}
        </div>

        <div className="mt-6 flex items-center justify-end gap-3 border-t border-outline-variant pt-4">
          <Button type="button" variant="outline" onClick={onClose} disabled={isSaving}>
            Cancelar
          </Button>
          <Button type="button" onClick={handleSave} disabled={!canSave}>
            {isSaving ? "Salvando..." : confirmRequired ? "Atribuir mesmo assim" : "Salvar atribuição"}
          </Button>
        </div>
      </div>
    </div>
  );
}

export function ActivitiesBoard({
  activities,
  canManage,
  alertsOnly = false,
  alertsToggleHref,
  hasActiveFilters = false,
  clearFiltersHref = "/activities",
  teamId = null,
  members = [],
}: {
  activities: BoardActivity[];
  canManage: boolean;
  alertsOnly?: boolean;
  alertsToggleHref?: string;
  hasActiveFilters?: boolean;
  clearFiltersHref?: string;
  teamId?: string | null;
  members?: BoardMemberOption[];
}) {
  const router = useRouter();
  const [items, setItems] = useState(activities);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [overColumn, setOverColumn] = useState<ActivityStatusValue | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [assigningId, setAssigningId] = useState<string | null>(null);

  useEffect(() => {
    setItems(activities);
  }, [activities]);

  const grouped = useMemo(() => {
    const map: Record<ActivityStatusValue, BoardActivity[]> = { PLANNED: [], IN_PROGRESS: [], BLOCKED: [], DONE: [] };
    for (const item of items) map[item.status].push(item);
    return map;
  }, [items]);

  const conflictCount = useMemo(() => items.filter((i) => i.hasDirectConflict).length, [items]);
  const riskCount = useMemo(() => items.filter((i) => !i.hasDirectConflict && i.hasNearRisk).length, [items]);
  const alertCount = conflictCount + riskCount;
  const assigningActivity = useMemo(() => items.find((i) => i.id === assigningId) ?? null, [items, assigningId]);

  function moveActivity(activityId: string, status: ActivityStatusValue) {
    if (!canManage) return;
    const current = items.find((i) => i.id === activityId);
    if (!current || current.status === status) return;

    const previous = items;
    const destination = COLUMNS.find((c) => c.status === status)?.title ?? status;
    setItems((prev) => prev.map((i) => (i.id === activityId ? { ...i, status } : i)));
    setError(null);
    setNotice(null);

    startTransition(async () => {
      const result = await updateActivityStatusAction({ activityId, status });
      if (!result.ok) {
        setItems(previous);
        setError(result.message ?? "Falha ao mover atividade.");
        return;
      }
      setNotice(`Atividade "${current.title}" movida para ${destination}.`);
      router.refresh();
    });
  }

  function onDrop(status: ActivityStatusValue) {
    if (!canManage || !draggingId) return;
    const id = draggingId;
    const current = items.find((i) => i.id === id);
    setOverColumn(null);
    setDraggingId(null);
    if (!current || current.status === status) return;
    moveActivity(id, status);
  }

  function handleAssigned(update: { activityId: string; assigneeMemberId: string; assigneeName: string; startDate: string; endDate: string }) {
    setItems((prev) =>
      prev.map((item) =>
        item.id === update.activityId
          ? {
              ...item,
              assigneeMemberId: update.assigneeMemberId,
              assigneeName: update.assigneeName,
              startDate: update.startDate,
              endDate: update.endDate,
            }
          : item,
      ),
    );
    const current = items.find((i) => i.id === update.activityId);
    setAssigningId(null);
    setError(null);
    setNotice(`Atribuição de "${current?.title ?? "atividade"}" atualizada para ${update.assigneeName}.`);
    router.refresh();
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        {alertCount > 0 ? (
          <div className="flex items-center gap-2 rounded-md border border-warning/40 bg-warning-container/40 px-4 py-3 text-[13px] text-on-warning-container" role="status" aria-live="polite">
            <TriangleAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
            <p>
              <span className="font-semibold tabular-nums">{alertCount}</span>{" "}
              {alertCount === 1 ? "atividade com alerta de agenda" : "atividades com alerta de agenda"}
              {conflictCount > 0 ? <span> · {conflictCount} conflito(s) direto(s)</span> : null}
              {riskCount > 0 ? <span> · {riskCount} risco(s) próximo(s)</span> : null}
              <span className="text-on-warning-container/80"> (aviso não bloqueante)</span>
            </p>
          </div>
        ) : <div />}
        {alertsToggleHref ? (
          <Button asChild variant={alertsOnly ? "default" : "outline"} size="sm" aria-pressed={alertsOnly}>
            <Link href={alertsToggleHref}>{alertsOnly ? "Mostrar todas" : "Mostrar apenas alertas"}</Link>
          </Button>
        ) : null}
      </div>

      {alertsOnly && alertCount === 0 ? (
        <div className="rounded-md border border-outline-variant bg-surface-container-low px-4 py-3 text-[13px] text-on-surface-variant">
          Nenhuma atividade com alerta de agenda no filtro atual.{" "}
          {alertsToggleHref ? <Link href={alertsToggleHref.replace(/([?&])conflicts=1(&?)/, (m, p1, p2) => (p2 ? p1 : "")).replace(/[?&]$/, "")} className="font-semibold text-primary underline-offset-2 hover:underline">Mostrar todas</Link> : null}
          {hasActiveFilters ? (
            <>
              {" "}·{" "}
              <Link href="/activities" className="font-semibold text-primary underline-offset-2 hover:underline">Limpar filtros</Link>
            </>
          ) : null}
        </div>
      ) : null}

      {items.length === 0 && hasActiveFilters && !alertsOnly ? (
        <div className="flex flex-col gap-3 rounded-md border border-outline-variant bg-surface-container-low px-4 py-4 text-[13px] text-on-surface-variant md:flex-row md:items-center md:justify-between">
          <p>Nenhuma atividade encontrada com os filtros atuais. Ajuste a busca ou limpe os filtros para ver o quadro completo.</p>
          <Button asChild variant="outline" size="sm">
            <Link href={clearFiltersHref}>Limpar filtros</Link>
          </Button>
        </div>
      ) : null}

      {error ? (
        <div className="rounded-md border border-error/30 bg-error-container px-4 py-3 text-[13px] text-on-error-container" role="alert" aria-live="assertive">{error}</div>
      ) : null}
      {notice ? (
        <div className="rounded-md border border-success/30 bg-success-container px-4 py-3 text-[13px] text-on-success-container" role="status" aria-live="polite">{notice}</div>
      ) : null}
      {canManage ? (
        <p className="text-[12px] text-on-surface-variant">Dica: arraste um card para mudar de coluna, use “Mover para…” no teclado, ou use “Atribuir” para trocar responsável.</p>
      ) : null}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {COLUMNS.map((column) => {
          const columnItems = grouped[column.status];
          const isOver = overColumn === column.status;
          return (
            <section
              key={column.status}
              className={`rounded-lg border p-3 md:p-4 transition-colors ${isOver ? "border-primary bg-surface-container" : "border-outline-variant bg-surface-container-low"}`}
              onDragOver={(e) => { if (!canManage) return; e.preventDefault(); setOverColumn(column.status); }}
              onDragLeave={() => setOverColumn((curr) => (curr === column.status ? null : curr))}
              onDrop={(e) => { e.preventDefault(); onDrop(column.status); }}
            >
              <header className="mb-4 flex items-center justify-between gap-3 px-1">
                <h2 className="font-display text-[16px] font-semibold leading-6 tracking-[-0.1px] text-on-surface">{column.title}</h2>
                <span className="inline-flex min-w-7 items-center justify-center rounded-full bg-surface-container-high px-2 py-0.5 text-[11px] font-semibold text-on-surface-variant tabular-nums">
                  {columnItems.length}
                </span>
              </header>

              <div className="flex min-h-[120px] flex-col gap-3">
                {columnItems.length === 0 ? (
                  <div className={`rounded-md border border-dashed px-4 py-6 text-center text-[13px] text-on-surface-variant ${isOver ? "border-primary bg-surface-container-lowest" : "border-outline-variant bg-surface-container-lowest/60"}`}>
                    {alertsOnly ? "Nenhuma atividade com alerta nesta coluna." : (canManage ? "Solte uma atividade aqui." : "Nenhuma atividade.")}
                  </div>
                ) : (
                  columnItems.map((activity) => {
                    const hasAlert = activity.hasDirectConflict || activity.hasNearRisk;
                    return (
                      <article
                        key={activity.id}
                        draggable={canManage && !isPending}
                        onDragStart={() => { setDraggingId(activity.id); setError(null); setNotice(null); }}
                        onDragEnd={() => { setDraggingId(null); setOverColumn(null); }}
                        className={`rounded-md border bg-surface-container-lowest p-4 shadow-none ${hasAlert ? "border-warning/60" : "border-outline-variant"} ${draggingId === activity.id ? "opacity-60" : ""} ${canManage ? "cursor-grab active:cursor-grabbing" : ""}`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <Link href={withTeamContext(`/activities/${activity.id}`, teamId)} className="min-w-0 flex-1 group">
                            <div className="min-w-0 flex-1">
                              <p className="font-mono text-[11px] text-on-surface-variant tabular-nums">{formatActivityCode(activity.activityNumber)}</p>
                              <p className="mt-0.5 text-[14px] font-semibold leading-5 text-on-surface group-hover:text-primary transition-colors">{activity.title}</p>
                            </div>
                            {activity.description ? (
                              <p className="mt-1 line-clamp-2 text-[12px] leading-5 text-on-surface-variant">{activity.description}</p>
                            ) : null}
                          </Link>
                          {canManage ? (
                            <div className="flex shrink-0 items-center gap-1">
                              <button
                                type="button"
                                draggable={false}
                                onDragStart={(e) => e.stopPropagation()}
                                onClick={(e) => { e.preventDefault(); e.stopPropagation(); setAssigningId(activity.id); setError(null); setNotice(null); }}
                                className="inline-flex h-8 items-center gap-1 rounded-md border border-outline-variant px-2 text-[11px] font-semibold text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface"
                                aria-label={`Atribuir ${formatActivityCode(activity.activityNumber)}`}
                              >
                                <UserRound className="h-3.5 w-3.5" aria-hidden="true" />
                                Atribuir
                              </button>
                              <Link href={withTeamContext(`/activities/${activity.id}/edit`, teamId)} className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-outline-variant text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface" aria-label={`Editar ${activity.title}`}>
                                <Pencil className="h-3.5 w-3.5" />
                              </Link>
                            </div>
                          ) : null}
                        </div>

                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          <Badge variant={statusBadgeVariant(activity.status)}>{formatActivityStatus(activity.status)}</Badge>
                          {isActivityOverdue(activity) ? (
                            <Badge variant="danger" aria-label="Atividade atrasada">Atrasada</Badge>
                          ) : null}
                          {activity.hasDirectConflict ? (
                            <Badge variant="warning" aria-label="Conflito direto de agenda">
                              <TriangleAlert className="mr-1 h-3 w-3" aria-hidden="true" />
                              Conflito
                            </Badge>
                          ) : activity.hasNearRisk ? (
                            <Badge variant="outline" className="border-warning/60 bg-warning-container/40 text-on-warning-container" aria-label="Risco próximo de indisponibilidade">
                              <TriangleAlert className="mr-1 h-3 w-3" aria-hidden="true" />
                              Risco próximo
                            </Badge>
                          ) : null}
                          <span className="text-[12px] text-on-surface-variant">{activity.assigneeName}</span>
                        </div>

                        {canManage ? (
                          <div className="mt-3 border-t border-outline-variant pt-3">
                            <label className="sr-only" htmlFor={`move-${activity.id}`}>Mover atividade {activity.title} para</label>
                            <select
                              id={`move-${activity.id}`}
                              className="h-9 w-full rounded-md border border-outline-variant bg-surface-container-lowest px-2 text-[12px] text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                              value={activity.status}
                              disabled={isPending}
                              draggable={false}
                              onChange={(e) => moveActivity(activity.id, e.target.value as ActivityStatusValue)}
                              aria-label={`Mover atividade ${activity.title} para outra coluna`}
                            >
                              {COLUMNS.map((c) => (
                                <option key={c.status} value={c.status} disabled={c.status === activity.status}>
                                  {c.status === activity.status ? `Atual: ${c.title}` : `Mover para: ${c.title}`}
                                </option>
                              ))}
                            </select>
                          </div>
                        ) : null}

                        <Link href={withTeamContext(`/activities/${activity.id}`, teamId)} className="mt-3 flex items-center justify-between gap-2 border-t border-outline-variant pt-3 text-[12px] text-on-surface-variant hover:text-on-surface">
                          <span className="flex items-center gap-2 min-w-0">
                            <CalendarDays className="h-3.5 w-3.5 shrink-0" />
                            <span className="font-mono text-[11px] truncate">{formatDateBr(new Date(activity.startDate))} - {formatDateBr(new Date(activity.endDate))}</span>
                          </span>
                          <span className={`shrink-0 text-[11px] font-semibold ${activity.status !== "DONE" && toUtcDayFromIso(activity.endDate) - toUtcDayFromIso(new Date().toISOString()) <= 1 ? "text-warning" : "text-on-surface-variant"}`}>
                            {activity.status === "DONE" ? "Concluída" : relativeDueLabelFromIso(activity.endDate)}
                          </span>
                        </Link>
                      </article>
                    );
                  })
                )}
              </div>
            </section>
          );
        })}
      </div>

      {canManage && assigningActivity ? (
        <AssignmentModal
          key={assigningActivity.id}
          activity={assigningActivity}
          members={members}
          onClose={() => setAssigningId(null)}
          onSaved={handleAssigned}
        />
      ) : null}
    </div>
  );
}
