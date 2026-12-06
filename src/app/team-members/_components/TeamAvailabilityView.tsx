"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { CalendarDays, ChevronLeft, ChevronRight, List, Pencil } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatTeamMemberStatus } from "@/lib/team-members";

type Member = { id: string; name: string; roleTitle: string; status: "ACTIVE" | "INACTIVE" };
type Unavailability = {
  id: string;
  teamMemberId: string;
  teamMemberName: string;
  teamMemberRole: string;
  type: "DAY_OFF" | "VACATION";
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
  note: string | null;
};

const WEEKDAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

function parseIsoDate(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}
function toIsoUtc(date: Date) {
  return date.toISOString().slice(0, 10);
}
function monthStartIso(year: number, monthIndex: number) {
  return toIsoUtc(new Date(Date.UTC(year, monthIndex, 1)));
}
function monthEndIso(year: number, monthIndex: number) {
  return toIsoUtc(new Date(Date.UTC(year, monthIndex + 1, 0)));
}
function overlaps(aStart: string, aEnd: string, bStart: string, bEnd: string) {
  return aStart <= bEnd && aEnd >= bStart;
}
function formatBr(iso: string) {
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}
function monthLabel(year: number, monthIndex: number) {
  const d = new Date(Date.UTC(year, monthIndex, 1));
  const name = new Intl.DateTimeFormat("pt-BR", { month: "long", timeZone: "UTC" }).format(d);
  return `${name.charAt(0).toUpperCase() + name.slice(1)} ${year}`;
}
function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("");
}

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
  const view = (searchParams.get("view") === "calendar" ? "calendar" : "list") as "list" | "calendar";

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

  const conflictsByUnavailabilityId = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of monthItems) map.set(item.id, 0);
    // Simple conflict indicator: overlapping unavailabilities for same member are not expected, but
    // we mark overlap with any other unavailability as "attention" only if same person? No.
    // Instead mark days where 2+ members are on vacation? Not a conflict by business rule.
    // Business conflict here = overlaps between different entries for same person (data issue) OR just show count 0.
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
  const conflictCount = Array.from(conflictsByUnavailabilityId.values()).filter((v) => v > 0).length;

  function setView(next: "list" | "calendar") {
    const params = new URLSearchParams(searchParams.toString());
    params.set("view", next);
    if (!params.get("month")) params.set("month", `${year}-${String(monthIndex + 1).padStart(2, "0")}`);
    router.push(`${pathname}?${params.toString()}`);
  }

  function navigateMonth(delta: number) {
    const d = new Date(Date.UTC(year, monthIndex + delta, 1));
    const params = new URLSearchParams(searchParams.toString());
    params.set("view", "calendar");
    params.set("month", `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`);
    params.delete("day");
    setLocalSelected(null);
    router.push(`${pathname}?${params.toString()}`);
  }

  function pickDay(iso: string) {
    setLocalSelected(iso);
    const params = new URLSearchParams(searchParams.toString());
    params.set("view", "calendar");
    params.set("month", `${year}-${String(monthIndex + 1).padStart(2, "0")}`);
    params.set("day", iso);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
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
        <button
          type="button"
          onClick={() => setView("list")}
          className={`inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm font-semibold border transition-colors ${view === "list" ? "bg-surface-variant text-on-surface border-outline-variant" : "bg-surface-container-lowest text-on-surface-variant border-outline-variant hover:bg-surface-container-low"}`}
        >
          <List className="h-4 w-4" /> Lista do time
        </button>
        <button
          type="button"
          onClick={() => setView("calendar")}
          className={`inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm font-semibold border transition-colors ${view === "calendar" ? "bg-surface-variant text-on-surface border-outline-variant" : "bg-surface-container-lowest text-on-surface-variant border-outline-variant hover:bg-surface-container-low"}`}
        >
          <CalendarDays className="h-4 w-4" /> Calendário mensal
        </button>
      </div>

      {view === "list" ? (
        <Card>
          <CardHeader className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
            <div>
              <CardTitle>Membros do time</CardTitle>
              <CardDescription>Nome, função e status dos membros.</CardDescription>
            </div>
            {!canManage ? <Badge variant="warning">Somente leitura</Badge> : null}
          </CardHeader>
          <CardContent>
            {members.length === 0 ? (
              <div className="rounded-lg border border-dashed border-outline-variant bg-surface-container-low/40 p-8 text-center">
                <p className="text-sm font-medium text-on-surface">Nenhuma pessoa cadastrada ainda.</p>
                <p className="mt-1 text-sm text-on-surface-variant">Comece cadastrando os membros do seu time.</p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nome</TableHead>
                    <TableHead>Função</TableHead>
                    <TableHead>Status</TableHead>
                    {canManage ? <TableHead className="text-right">Ações</TableHead> : null}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {members.map((member) => (
                    <TableRow key={member.id}>
                      <TableCell className="font-medium">{member.name}</TableCell>
                      <TableCell className="text-on-surface-variant">{member.roleTitle}</TableCell>
                      <TableCell>
                        <Badge variant={member.status === "ACTIVE" ? "success" : "muted"}>{formatTeamMemberStatus(member.status)}</Badge>
                      </TableCell>
                      {canManage ? (
                        <TableCell className="text-right">
                          <Button asChild variant="outline" size="sm"><Link href={`/team-members/${member.id}/edit`}>Editar</Link></Button>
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
              <span className="inline-flex items-center gap-2"><span className="h-3 w-3 rounded-sm border border-warning bg-warning-container" />Conflito de cadastro</span>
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
                  const hasConflict = dayItems.some((u) => (conflictsByUnavailabilityId.get(u.id) ?? 0) > 0);
                  const isSelected = cell.iso === selectedDay;
                  return (
                    <button
                      type="button"
                      key={`${cell.iso ?? "empty"}-${idx}`}
                      disabled={!cell.iso}
                      onClick={() => cell.iso && pickDay(cell.iso)}
                      className={`min-h-[110px] border-b border-r border-outline-variant p-2 text-left align-top transition-colors ${!cell.iso ? "bg-surface-container-low/40" : "bg-surface-container-lowest hover:bg-surface-container-low/40"} ${isSelected ? "ring-2 ring-inset ring-primary" : ""}`}
                    >
                      {cell.day ? (
                        <div className="flex h-full flex-col gap-2">
                          <span className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-[12px] font-semibold ${isSelected ? "bg-primary text-on-primary" : "text-on-surface-variant"}`}>{cell.day}</span>
                          <div className="flex flex-col gap-1">
                            {dayItems.slice(0, 2).map((item) => {
                              const conflict = (conflictsByUnavailabilityId.get(item.id) ?? 0) > 0;
                              return (
                                <span key={item.id} className={`truncate rounded px-1.5 py-0.5 text-[10px] font-semibold ${conflict ? "bg-warning-container text-on-warning-container border border-warning/40" : "bg-surface-variant text-on-surface border border-outline-variant"}`}>
                                  {item.teamMemberName.split(" ")[0]}
                                </span>
                              );
                            })}
                            {dayItems.length > 2 ? <span className="text-[10px] text-on-surface-variant">+{dayItems.length - 2} mais</span> : null}
                          </div>
                          {hasConflict ? <span className="mt-auto text-[10px] font-semibold text-warning">Conflito</span> : null}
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
                    const conflict = (conflictsByUnavailabilityId.get(item.id) ?? 0) > 0;
                    return (
                      <div key={item.id} className={`rounded-md border p-3 ${conflict ? "border-warning/50 bg-warning-container/30" : "border-outline-variant bg-surface-container-low"}`}>
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-surface-container-high text-[10px] font-semibold text-on-surface-variant">{initials(item.teamMemberName)}</span>
                            <div className="min-w-0">
                              <p className="truncate text-[13px] font-semibold text-on-surface">{item.teamMemberName}</p>
                              <p className="truncate text-[11px] text-on-surface-variant">{item.teamMemberRole}</p>
                            </div>
                          </div>
                          {canManage ? (
                            <Link href={`/unavailabilities/${item.id}/edit`} className="inline-flex h-7 w-7 items-center justify-center rounded border border-outline-variant text-on-surface-variant hover:bg-surface-container-lowest" aria-label="Editar indisponibilidade">
                              <Pencil className="h-3.5 w-3.5" />
                            </Link>
                          ) : null}
                        </div>
                        <p className="mt-2 text-[12px] text-on-surface-variant">{item.type === "VACATION" ? "Férias" : "Folga"} • {formatBr(item.startDate)} a {formatBr(item.endDate)}</p>
                        {conflict ? <p className="mt-1 text-[11px] font-semibold text-on-warning-container">Atenção: sobreposição de cadastro para a mesma pessoa.</p> : null}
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
                  <div className="flex items-center justify-between"><span className="text-on-surface-variant">Conflitos de cadastro</span><span className={`rounded px-2 py-0.5 font-mono text-[11px] tabular-nums ${conflictCount > 0 ? "bg-warning-container text-on-warning-container" : "bg-surface-container-high text-on-surface-variant"}`}>{conflictCount}</span></div>
                </CardContent>
              </Card>
            </aside>
          </div>
        </div>
      )}
    </div>
  );
}
