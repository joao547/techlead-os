"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { CalendarDays, ChevronLeft, ChevronRight, List, Pencil, CalendarPlus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatHourBalance, formatTeamMemberStatus } from "@/lib/team-members";
import { withTeamContext } from "@/lib/team-context";

type Member = {
  id: string;
  name: string;
  roleTitle: string;
  status: "ACTIVE" | "INACTIVE";
  hourBalance: number;
  upcomingUnavailability?: { type: "DAY_OFF" | "VACATION"; startDate: string; endDate: string } | null;
  activeActivitiesCount?: number;
};
type ConflictingActivity = { id: string; title: string; startDate: string; endDate: string };
type Unavailability = {
  id: string;
  teamMemberId: string;
  teamMemberName: string;
  teamMemberRole: string;
  type: "DAY_OFF" | "VACATION";
  startDate: string;
  endDate: string;
  note: string | null;
  conflictingActivities?: ConflictingActivity[];
};

const WEEKDAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

function toIsoUtc(date: Date) { return date.toISOString().slice(0, 10); }
function monthStartIso(year: number, monthIndex: number) { return toIsoUtc(new Date(Date.UTC(year, monthIndex, 1))); }
function monthEndIso(year: number, monthIndex: number) { return toIsoUtc(new Date(Date.UTC(year, monthIndex + 1, 0))); }
function overlaps(aStart: string, aEnd: string, bStart: string, bEnd: string) { return aStart <= bEnd && aEnd >= bStart; }
function formatBr(iso: string) { const [y, m, d] = iso.split("-"); return `${d}/${m}/${y}`; }
function monthLabel(year: number, monthIndex: number) {
  const d = new Date(Date.UTC(year, monthIndex, 1));
  const name = new Intl.DateTimeFormat("pt-BR", { month: "long", timeZone: "UTC" }).format(d);
  return `${name.charAt(0).toUpperCase() + name.slice(1)} ${year}`;
}
function initials(name: string) { return name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join(""); }

export function TeamAvailabilityView({
  members,
  unavailabilities,
  canManage,
  initialMonth,
}: {
  members: Member[];
  unavailabilities: Unavailability[];
  canManage: boolean;
  initialMonth?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const teamId = searchParams.get("teamId");
  const view = (searchParams.get("view") === "calendar" ? "calendar" : "list") as "list" | "calendar";
  const [memberFilter, setMemberFilter] = useState<"ALL" | "WITH_UPCOMING" | "AVAILABLE" | "ACTIVE" | "INACTIVE">("ALL");

  const now = new Date();
  const fallbackMonth = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
  const monthParam = searchParams.get("month") || initialMonth || fallbackMonth;
  const [yearStr, monthStr] = monthParam.split("-");
  const year = Number(yearStr) || now.getUTCFullYear();
  const monthIndex = Math.min(11, Math.max(0, (Number(monthStr) || (now.getUTCMonth() + 1)) - 1));

  const selectedFromUrl = searchParams.get("day");
  const [localSelected, setLocalSelected] = useState<string | null>(null);
  const monthStart = monthStartIso(year, monthIndex);
  const monthEnd = monthEndIso(year, monthIndex);
  const selectedDay = localSelected && localSelected >= monthStart && localSelected <= monthEnd
    ? localSelected
    : (selectedFromUrl && selectedFromUrl >= monthStart && selectedFromUrl <= monthEnd ? selectedFromUrl : monthStart);

  const monthItems = useMemo(
    () => unavailabilities.filter((u) => overlaps(u.startDate, u.endDate, monthStart, monthEnd)),
    [unavailabilities, monthStart, monthEnd]
  );

  const cadastroOverlapById = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of monthItems) map.set(item.id, 0);
    for (let i = 0; i < monthItems.length; i++) {
      for (let j = i + 1; j < monthItems.length; j++) {
        const a = monthItems[i];
        const b = monthItems[j];
        if (a.teamMemberId === b.teamMemberId && overlaps(a.startDate, a.endDate, b.startDate, b.endDate)) {
          map.set(a.id, (map.get(a.id) ?? 0) + 1);
          map.set(b.id, (map.get(b.id) ?? 0) + 1);
        }
      }
    }
    return map;
  }, [monthItems]);

  const selectedItems = useMemo(
    () => monthItems.filter((u) => selectedDay >= u.startDate && selectedDay <= u.endDate),
    [monthItems, selectedDay]
  );

  const monthMembersCount = new Set(monthItems.map((u) => u.teamMemberId)).size;
  const cadastroOverlapCount = Array.from(cadastroOverlapById.values()).filter((v) => v > 0).length;
  const activityConflictCount = monthItems.filter((u) => (u.conflictingActivities?.length ?? 0) > 0).length;

  const filteredMembers = useMemo(() => {
    return members.filter((m) => {
      if (memberFilter === "WITH_UPCOMING") return Boolean(m.upcomingUnavailability);
      if (memberFilter === "AVAILABLE") return !m.upcomingUnavailability && m.status === "ACTIVE";
      if (memberFilter === "ACTIVE") return m.status === "ACTIVE";
      if (memberFilter === "INACTIVE") return m.status === "INACTIVE";
      return true;
    });
  }, [members, memberFilter]);

  function setView(next: "list" | "calendar") {
    const params = new URLSearchParams(searchParams.toString());
    params.set("view", next);
    if (!params.get("month")) params.set("month", `${year}-${String(monthIndex + 1).padStart(2, "0")}`);
    router.push(withTeamContext(`${pathname}?${params.toString()}`, teamId));
  }

  function navigateMonth(delta: number) {
    const d = new Date(Date.UTC(year, monthIndex + delta, 1));
    const params = new URLSearchParams(searchParams.toString());
    params.set("view", "calendar");
    params.set("month", `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`);
    params.delete("day");
    setLocalSelected(null);
    router.push(withTeamContext(`${pathname}?${params.toString()}`, teamId));
  }

  function pickDay(iso: string) {
    setLocalSelected(iso);
    const params = new URLSearchParams(searchParams.toString());
    params.set("view", "calendar");
    params.set("month", `${year}-${String(monthIndex + 1).padStart(2, "0")}`);
    params.set("day", iso);
    router.replace(withTeamContext(`${pathname}?${params.toString()}`, teamId), { scroll: false });
  }

  const firstDay = new Date(Date.UTC(year, monthIndex, 1));
  const startOffset = firstDay.getUTCDay();
  const daysInMonth = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
  const cells: Array<{ iso: string | null; day: number | null }> = [];
  for (let i = 0; i < startOffset; i++) cells.push({ iso: null, day: null });
  for (let day = 1; day <= daysInMonth; day++) {
    const iso = toIsoUtc(new Date(Date.UTC(year, monthIndex, day)));
    cells.push({ iso, day });
  }
  while (cells.length % 7 !== 0) cells.push({ iso: null, day: null });

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <button type="button" onClick={() => setView("list")} className={`inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm font-semibold border transition-colors ${view === "list" ? "bg-surface-variant text-on-surface border-outline-variant" : "bg-surface-container-lowest text-on-surface-variant border-outline-variant hover:bg-surface-container-low"}`}>
          <List className="h-4 w-4" /> Lista do time
        </button>
        <button type="button" onClick={() => setView("calendar")} className={`inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm font-semibold border transition-colors ${view === "calendar" ? "bg-surface-variant text-on-surface border-outline-variant" : "bg-surface-container-lowest text-on-surface-variant border-outline-variant hover:bg-surface-container-low"}`}>
          <CalendarDays className="h-4 w-4" /> Calendário mensal
        </button>
      </div>

      {view === "list" ? (
        <Card>
          <CardHeader className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div>
              <CardTitle>Membros do time</CardTitle>
              <CardDescription>Nome, função, status, próximas férias e atividades ativas.</CardDescription>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-full md:w-56">
                <Select aria-label="Filtrar membros" value={memberFilter} onChange={(e) => setMemberFilter(e.target.value as typeof memberFilter)}>
                  <option value="ALL">Todos</option>
                  <option value="WITH_UPCOMING">Com férias programadas</option>
                  <option value="AVAILABLE">Disponíveis</option>
                  <option value="ACTIVE">Ativos</option>
                  <option value="INACTIVE">Inativos</option>
                </Select>
              </div>
              {!canManage ? <Badge variant="warning">Somente leitura</Badge> : null}
            </div>
          </CardHeader>
          <CardContent>
            {filteredMembers.length === 0 ? (
              <div className="rounded-lg border border-dashed border-outline-variant bg-surface-container-low/40 p-8 text-center">
                <p className="text-sm font-medium text-on-surface">Nenhum membro encontrado.</p>
                <p className="mt-1 text-sm text-on-surface-variant">Ajuste o filtro ou cadastre um novo membro.</p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nome</TableHead>
                    <TableHead>Função</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Banco de horas</TableHead>
                    <TableHead>Próximas férias/folgas</TableHead>
                    <TableHead>Atividades ativas</TableHead>
                    {canManage ? <TableHead className="text-right">Ações</TableHead> : null}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredMembers.map((member) => (
                    <TableRow key={member.id}>
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-3">
                          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface-container-high border border-outline-variant text-[11px] font-semibold text-on-surface-variant">
                            {initials(member.name)}
                          </span>
                          <span>{member.name}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-on-surface-variant">{member.roleTitle}</TableCell>
                      <TableCell>
                        <Badge variant={member.status === "ACTIVE" ? "success" : "muted"}>{formatTeamMemberStatus(member.status)}</Badge>
                      </TableCell>
                      <TableCell>
                        <span className={`inline-flex items-center rounded px-2 py-1 text-[12px] font-semibold tabular-nums ${member.hourBalance < 0 ? "bg-error-container text-on-error-container" : "bg-surface-container-high text-on-surface"}`}>
                          {formatHourBalance(member.hourBalance)}
                        </span>
                      </TableCell>
                      <TableCell className="text-on-surface-variant">
                        {member.upcomingUnavailability ? (
                          <span>
                            {member.upcomingUnavailability.type === "VACATION" ? "Férias" : "Folga"} — {formatBr(member.upcomingUnavailability.startDate)} a {formatBr(member.upcomingUnavailability.endDate)}
                          </span>
                        ) : <span className="text-on-surface-variant/70">Sem programação</span>}
                      </TableCell>
                      <TableCell className="font-mono text-[12px] text-on-surface tabular-nums">{member.activeActivitiesCount ?? 0}</TableCell>
                      {canManage ? (
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-2">
                            <Button asChild variant="ghost" size="sm"><Link href={withTeamContext(`/unavailabilities/new?teamMemberId=${member.id}`, teamId)} aria-label={`Registrar indisponibilidade de ${member.name}`}><CalendarPlus className="h-3.5 w-3.5" />Indisponibilidade</Link></Button>
                            <Button asChild variant="outline" size="sm"><Link href={withTeamContext(`/team-members/${member.id}/edit`, teamId)} aria-label={`Editar ${member.name}`}><Pencil className="h-3.5 w-3.5" />Editar</Link></Button>
                          </div>
                        </TableCell>
                      ) : null}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-outline-variant bg-surface-container-lowest p-4">
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => navigateMonth(-1)} className="inline-flex h-8 w-8 items-center justify-center rounded border border-outline-variant text-on-surface-variant hover:bg-surface-container-low" aria-label="Mês anterior">
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="min-w-[180px] text-center font-display text-[18px] font-semibold text-on-surface">{monthLabel(year, monthIndex)}</span>
              <button type="button" onClick={() => navigateMonth(1)} className="inline-flex h-8 w-8 items-center justify-center rounded border border-outline-variant text-on-surface-variant hover:bg-surface-container-low" aria-label="Próximo mês">
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-[13px] text-on-surface-variant">
              <span className="inline-flex items-center gap-2"><span className="h-3 w-3 rounded-sm border border-outline-variant bg-surface-variant" />Férias/folga</span>
              <span className="inline-flex items-center gap-2"><span className="h-3 w-3 rounded-sm border border-warning bg-warning-container" />Conflito com atividade</span>
              <span className="inline-flex items-center gap-2"><span className="h-3 w-3 rounded-sm border border-secondary/40 bg-secondary-container" />Sobreposição de cadastro</span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-4 items-start">
            <div className="xl:col-span-3 overflow-hidden rounded-md border border-outline-variant bg-surface-container-lowest">
              <div className="grid grid-cols-7 border-b border-outline-variant bg-surface-container-low">
                {WEEKDAYS.map((day) => (
                  <div key={day} className="px-2 py-2 text-center text-[11px] font-semibold text-on-surface-variant">{day}</div>
                ))}
              </div>
              <div className="grid grid-cols-7">
                {cells.map((cell, idx) => {
                  const dayItems = cell.iso ? monthItems.filter((u) => cell.iso! >= u.startDate && cell.iso! <= u.endDate) : [];
                  const hasActivityConflict = dayItems.some((u) => (u.conflictingActivities?.length ?? 0) > 0);
                  const hasCadastroOverlap = dayItems.some((u) => (cadastroOverlapById.get(u.id) ?? 0) > 0);
                  const isSelected = cell.iso === selectedDay;
                  return (
                    <button type="button" key={`${cell.iso ?? "empty"}-${idx}`} disabled={!cell.iso} onClick={() => cell.iso && pickDay(cell.iso)} className={`min-h-[110px] border-b border-r border-outline-variant p-2 text-left align-top transition-colors ${!cell.iso ? "bg-surface-container-low/40" : "bg-surface-container-lowest hover:bg-surface-container-low/40"} ${isSelected ? "ring-2 ring-inset ring-primary" : ""}`}>
                      {cell.day ? (
                        <div className="flex h-full flex-col gap-2">
                          <span className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-[12px] font-semibold ${isSelected ? "bg-primary text-on-primary" : "text-on-surface-variant"}`}>{cell.day}</span>
                          <div className="flex flex-col gap-1">
                            {dayItems.slice(0, 2).map((item) => {
                              const hasConflict = (item.conflictingActivities?.length ?? 0) > 0;
                              const hasOverlap = (cadastroOverlapById.get(item.id) ?? 0) > 0;
                              return (
                                <span key={item.id} className={`truncate rounded px-1.5 py-0.5 text-[10px] font-semibold ${hasConflict ? "bg-warning-container text-on-warning-container border border-warning/40" : hasOverlap ? "bg-secondary-container text-on-secondary-container border border-secondary/30" : "bg-surface-variant text-on-surface border border-outline-variant"}`}>
                                  {item.teamMemberName.split(" ")[0]}
                                </span>
                              );
                            })}
                            {dayItems.length > 2 ? <span className="text-[10px] text-on-surface-variant">+{dayItems.length - 2} mais</span> : null}
                          </div>
                          {hasActivityConflict ? <span className="mt-auto text-[10px] font-semibold text-warning">Conflito com atividade</span> : hasCadastroOverlap ? <span className="mt-auto text-[10px] font-semibold text-on-secondary-container">Sobreposição</span> : null}
                        </div>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>

            <aside className="flex flex-col gap-4">
              <Card className="border-outline-variant bg-surface-container-lowest">
                <CardHeader className="pb-3">
                  <p className="text-[11px] font-semibold tracking-[0.3px] text-on-surface-variant">Detalhes do dia</p>
                  <CardTitle className="font-display text-[22px] leading-7">{formatBr(selectedDay)}</CardTitle>
                  <CardDescription>{selectedItems.length} registro(s) neste dia</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {selectedItems.length === 0 ? (
                    <p className="text-[13px] text-on-surface-variant">Nenhuma indisponibilidade neste dia.</p>
                  ) : selectedItems.map((item) => {
                    const conflicts = item.conflictingActivities ?? [];
                    const hasOverlap = (cadastroOverlapById.get(item.id) ?? 0) > 0;
                    return (
                      <div key={item.id} className={`rounded-md border p-3 ${conflicts.length > 0 ? "border-warning/50 bg-warning-container/30" : "border-outline-variant bg-surface-container-low"}`}>
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-surface-container-high text-[10px] font-semibold text-on-surface-variant">{initials(item.teamMemberName)}</span>
                            <div className="min-w-0">
                              <p className="truncate text-[13px] font-semibold text-on-surface">{item.teamMemberName}</p>
                              <p className="truncate text-[11px] text-on-surface-variant">{item.teamMemberRole}</p>
                            </div>
                          </div>
                          {canManage ? (
                            <Link href={withTeamContext(`/unavailabilities/${item.id}/edit`, teamId)} className="inline-flex h-7 w-7 items-center justify-center rounded border border-outline-variant text-on-surface-variant hover:bg-surface-container-lowest" aria-label="Editar indisponibilidade">
                              <Pencil className="h-3.5 w-3.5" />
                            </Link>
                          ) : null}
                        </div>
                        <p className="mt-2 text-[12px] text-on-surface-variant">{item.type === "VACATION" ? "Férias" : "Folga"} • {formatBr(item.startDate)} a {formatBr(item.endDate)}</p>
                        {conflicts.length > 0 ? (
                          <div className="mt-2 space-y-1">
                            <p className="text-[11px] font-semibold text-on-warning-container">Conflito com atividade:</p>
                            {conflicts.map((a) => (
                              <p key={a.id} className="text-[11px] text-on-warning-container">
                                <Link href={withTeamContext(`/activities/${a.id}`, teamId)} className="underline-offset-2 hover:underline">{a.title}</Link>
                                <span className="text-on-warning-container/80"> ({formatBr(a.startDate)} a {formatBr(a.endDate)})</span>
                              </p>
                            ))}
                          </div>
                        ) : null}
                        {hasOverlap ? <p className="mt-1 text-[11px] font-semibold text-on-secondary-container">Atenção: sobreposição de cadastro para a mesma pessoa.</p> : null}
                      </div>
                    );
                  })}
                </CardContent>
              </Card>

              <Card className="border-outline-variant bg-surface-container-lowest">
                <CardHeader className="pb-2">
                  <CardTitle className="font-display text-[16px]">Resumo do mês</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-[13px]">
                  <div className="flex items-center justify-between"><span className="text-on-surface-variant">Membros com férias/folga</span><span className="font-mono text-on-surface tabular-nums">{monthMembersCount} de {members.length}</span></div>
                  <div className="flex items-center justify-between"><span className="text-on-surface-variant">Registros no mês</span><span className="font-mono text-on-surface tabular-nums">{monthItems.length}</span></div>
                  <div className="flex items-center justify-between"><span className="text-on-surface-variant">Conflitos com atividade</span><span className={`rounded px-2 py-0.5 font-mono text-[11px] tabular-nums ${activityConflictCount > 0 ? "bg-warning-container text-on-warning-container" : "bg-surface-container-high text-on-surface-variant"}`}>{activityConflictCount}</span></div>
                  <div className="flex items-center justify-between"><span className="text-on-surface-variant">Sobreposições de cadastro</span><span className={`rounded px-2 py-0.5 font-mono text-[11px] tabular-nums ${cadastroOverlapCount > 0 ? "bg-secondary-container text-on-secondary-container" : "bg-surface-container-high text-on-surface-variant"}`}>{cadastroOverlapCount}</span></div>
                </CardContent>
              </Card>
            </aside>
          </div>
        </div>
      )}
    </div>
  );
}
