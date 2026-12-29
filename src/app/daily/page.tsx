import Link from "next/link";
import { redirect } from "next/navigation";
import { CalendarDays, MessageSquareText, UserRound, AlertTriangle } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getServerAuthSession } from "@/lib/auth";
import { hasRole } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";
import { classifyDailyDay, countBusinessDaysUpTo, formatDateBr, getBusinessWeekRange, hasImpedimentText, isBusinessDay, toDateOnlyUtc, type DailyMemberRef } from "@/lib/daily";
import { isIsoDate } from "@/lib/validators";
import { resolveTeamContext } from "@/lib/team-data";
import { withTeamContext } from "@/lib/team-context";
import { dailyScopeWhere, memberScopeWhere, resolveSelectedMemberId } from "@/lib/read-scope";

type Props = {
  searchParams?: Promise<{
    date?: string;
    memberId?: string;
    view?: string;
    teamId?: string;
  }>;
};

function todayIsoUtc() {
  return new Date().toISOString().slice(0, 10);
}

function MetricCard({ label, value, hint, icon: Icon }: { label: string; value: number; hint: string; icon: typeof MessageSquareText }) {
  return (
    <Card className="border-outline-variant bg-surface-container-lowest">
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[13px] font-medium text-on-surface-variant">{label}</p>
            <p className="mt-2 font-mono text-[30px] font-semibold leading-8 tracking-[-0.4px] text-on-surface tabular-nums">{value}</p>
            <p className="mt-2 text-[12px] leading-5 text-on-surface-variant">{hint}</p>
          </div>
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-outline-variant bg-surface-container-low text-primary">
            <Icon className="h-4 w-4" aria-hidden="true" />
          </span>
        </div>
      </CardContent>
    </Card>
  );
}

function preview(text: string | null | undefined, max = 90) {
  if (!text) return "—";
  const normalized = text
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*[-*•]\s+/, "").replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .join(" · ");
  if (!normalized) return "—";
  return normalized.length > max ? `${normalized.slice(0, max - 1)}…` : normalized;
}

function buildHref(params: { date?: string; memberId?: string; view?: string; teamId?: string | null }) {
  const sp = new URLSearchParams();
  if (params.teamId) sp.set("teamId", params.teamId);
  if (params.date) sp.set("date", params.date);
  if (params.memberId) sp.set("memberId", params.memberId);
  if (params.view) sp.set("view", params.view);
  const qs = sp.toString();
  return `/daily${qs ? `?${qs}` : ""}`;
}

export default async function DailyPage({ searchParams }: Props) {
  const session = await getServerAuthSession();
  if (!session?.user) redirect("/login");
  const canManage = hasRole(session, ["TECH_LEAD"]);

  const ownMember = await prisma.teamMember.findFirst({
    where: { userId: session.user.id },
    select: { id: true, name: true },
  });

  const sp = (await searchParams) ?? {};
  const { teamId, teams } = await resolveTeamContext(sp);

  if (!canManage && !ownMember) {
    return (
      <AppShell
        title="Daily / Standup"
        description="Acompanhe o que foi feito, o que vem a seguir e os impedimentos do time."
        role={session.user.role}
        userName={session.user.name}
        userEmail={session.user.email}
        teams={teams}
        selectedTeamId={teamId}
      >
        <Card className="border-outline-variant bg-surface-container-lowest">
          <CardHeader>
            <CardTitle>Vínculo de usuário não encontrado</CardTitle>
            <CardDescription>Seu usuário não está vinculado a um membro do time. Peça a um Tech Lead para ajustar seu cadastro.</CardDescription>
          </CardHeader>
        </Card>
      </AppShell>
    );
  }

  const requestedDate = typeof sp.date === "string" && isIsoDate(sp.date) ? sp.date : todayIsoUtc();
  const selectedDate = isBusinessDay(requestedDate) ? requestedDate : todayIsoUtc();
  const selectedDateObj = toDateOnlyUtc(selectedDate);
  const selectedDateLabel = formatDateBr(selectedDateObj);
  const requestedMemberId = typeof sp.memberId === "string" && sp.memberId ? sp.memberId : undefined;
  const selectedMemberId = resolveSelectedMemberId(canManage, requestedMemberId, ownMember?.id);
  const view = sp.view === "pending" ? "pending" : "all";

  const ownScopeWhere = dailyScopeWhere(canManage, ownMember?.id);
  const ownTeamScopeWhere = memberScopeWhere(canManage, ownMember?.id);

  const activeMembers = canManage
    ? await prisma.teamMember.findMany({
        where: { status: "ACTIVE", ...(teamId ? { teamId } : {}) },
        orderBy: { name: "asc" },
        select: { id: true, name: true },
      })
    : (ownMember ? [{ id: ownMember.id, name: ownMember.name }] : []);

  const [dayEntries, weekEntries, absences, recentImpediments] = await Promise.all([
    prisma.dailyEntry.findMany({
      where: {
        date: selectedDateObj,
        ...ownScopeWhere,
        teamMember: { status: "ACTIVE", ...(teamId ? { teamId } : {}), ...ownTeamScopeWhere },
      },
      include: { teamMember: { select: { id: true, name: true, roleTitle: true, status: true } } },
      orderBy: [{ teamMember: { name: "asc" } }],
    }),
    (() => {
      const { start, end } = getBusinessWeekRange(selectedDate);
      return prisma.dailyEntry.findMany({
        where: {
          date: { gte: toDateOnlyUtc(start), lte: toDateOnlyUtc(end) },
          ...ownScopeWhere,
          teamMember: { status: "ACTIVE", ...(teamId ? { teamId } : {}), ...ownTeamScopeWhere },
        },
        select: { teamMemberId: true, date: true },
      });
    })(),
    prisma.memberUnavailability.findMany({
      where: {
        ...ownScopeWhere,
        teamMember: { status: "ACTIVE", ...(teamId ? { teamId } : {}), ...ownTeamScopeWhere },
        startDate: { lte: selectedDateObj },
        endDate: { gte: selectedDateObj },
      },
      select: { teamMemberId: true, type: true },
      orderBy: [{ startDate: "asc" }],
    }),
    prisma.dailyEntry.findMany({
      where: {
        ...ownScopeWhere,
        teamMember: { status: "ACTIVE", ...(teamId ? { teamId } : {}), ...ownTeamScopeWhere },
        impediments: { not: null },
      },
      include: { teamMember: { select: { id: true, name: true } } },
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
      take: 20,
    }),
  ]);

  const doneIdSet = new Set(dayEntries.map((e) => e.teamMemberId));
  const absenceByMember = new Map<string, "DAY_OFF" | "VACATION">();
  for (const a of absences) {
    if (!absenceByMember.has(a.teamMemberId)) absenceByMember.set(a.teamMemberId, a.type);
  }
  const activeMemberRefs: DailyMemberRef[] = activeMembers.map((m) => ({ id: m.id, name: m.name }));
  const { expected, pending, registered } = classifyDailyDay({
    dateIso: selectedDate,
    activeMembers: activeMemberRefs,
    registeredMemberIds: Array.from(doneIdSet),
    absentMemberIds: Array.from(absenceByMember.keys()),
  });

  const doneCount = registered.length;
  const pendingCount = pending.length;
  const absentCount = absenceByMember.size;

  const weekExpectedCount = countBusinessDaysUpTo(selectedDate);
  const doneByMember = new Map<string, number>();
  for (const e of weekEntries) {
    const iso = e.date.toISOString().slice(0, 10);
    if (!isBusinessDay(iso) || iso > selectedDate) continue;
    doneByMember.set(e.teamMemberId, (doneByMember.get(e.teamMemberId) ?? 0) + 1);
  }
  const pendingWeekByMember = activeMembers
    .map((m) => {
      const done = doneByMember.get(m.id) ?? 0;
      const missing = Math.max(0, weekExpectedCount - done);
      return { ...m, done, missing };
    })
    .filter((m) => m.missing > 0)
    .sort((a, b) => b.missing - a.missing || a.name.localeCompare(b.name));

  const visibleEntries = selectedMemberId ? dayEntries.filter((e) => e.teamMemberId === selectedMemberId) : dayEntries;
  const visiblePending = selectedMemberId ? pending.filter((m) => m.id === selectedMemberId) : pending;
  const impedimentItems = recentImpediments
    .filter((e) => hasImpedimentText(e.impediments))
    .map((e) => ({ ...e, impediments: (e.impediments ?? "").trim() }))
    .slice(0, 5);

  const selectedMemberLabel = selectedMemberId
    ? activeMembers.find((m) => m.id === selectedMemberId)?.name ?? "Membro selecionado"
    : null;
  const contextLabel = teamId ? (teams.find((t) => t.id === teamId)?.name ?? "Time selecionado") : "Todos os times";

  const absentMembers = activeMembers
    .filter((m) => absenceByMember.has(m.id))
    .map((m) => ({ ...m, absenceType: absenceByMember.get(m.id)! }));

  return (
    <AppShell
      title="Daily / Standup"
      description="Acompanhe o que foi feito, o que vem a seguir e os impedimentos do time."
      role={session.user.role}
      userName={session.user.name}
      userEmail={session.user.email}
      teams={teams}
      selectedTeamId={teamId}
      actions={canManage ? <Button asChild><Link href={withTeamContext(`/daily/new?date=${selectedDate}`, teamId)}>Registrar daily</Link></Button> : undefined}
    >
      <div className="space-y-6">
        <Card className="border-outline-variant bg-surface-container-lowest">
          <CardHeader className="space-y-4">
            <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
              <div>
                <CardTitle className="font-display text-[24px] leading-8 tracking-[-0.2px]">Painel da daily</CardTitle>
                <CardDescription>Visão do dia {selectedDateLabel}. Use o filtro para revisar por pessoa ou focar nos pendentes.</CardDescription>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="secondary">Dia útil</Badge>
                <Badge variant={pendingCount > 0 ? "warning" : "success"}>{pendingCount > 0 ? `${pendingCount} pendente(s)` : "Sem pendências"}</Badge>
              </div>
            </div>

            <form method="get" className="grid gap-3 rounded-lg border border-outline-variant bg-surface-container-low p-4 md:grid-cols-[180px_minmax(0,1fr)_auto_auto] md:items-end">
              {teamId ? <input type="hidden" name="teamId" value={teamId} /> : null}
              <div className="space-y-2">
                <Label htmlFor="date">Data</Label>
                <Input id="date" name="date" type="date" defaultValue={selectedDate} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="memberId">Membro</Label>
                {canManage ? (
                  <Select id="memberId" name="memberId" defaultValue={selectedMemberId ?? ""}>
                    <option value="">Todos os membros</option>
                    {activeMembers.map((m) => (
                      <option key={m.id} value={m.id}>{m.name}</option>
                    ))}
                  </Select>
                ) : (
                  <>
                    <input type="hidden" name="memberId" value={selectedMemberId ?? ""} />
                    <Input id="memberId-display" value={ownMember?.name ?? ""} disabled readOnly />
                  </>
                )}
              </div>
              {view === "pending" ? <input type="hidden" name="view" value="pending" /> : null}
              <Button type="submit" variant="secondary">Aplicar</Button>
              <Button asChild variant="ghost"><Link href={withTeamContext("/daily", teamId)}>Limpar</Link></Button>
            </form>

            <div className="flex flex-wrap items-center gap-2">
              <Link
                href={buildHref({ date: selectedDate, memberId: selectedMemberId, teamId })}
                className={`inline-flex items-center rounded-md border px-3 py-2 text-sm font-semibold transition-colors ${view === "all" ? "border-outline-variant bg-surface-variant text-on-surface" : "border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container-low"}`}
              >
                Todos os registros
              </Link>
              <Link
                href={buildHref({ date: selectedDate, memberId: selectedMemberId, view: "pending", teamId })}
                className={`inline-flex items-center rounded-md border px-3 py-2 text-sm font-semibold transition-colors ${view === "pending" ? "border-outline-variant bg-surface-variant text-on-surface" : "border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container-low"}`}
              >
                Pendentes ({pendingCount})
              </Link>
              {selectedMemberLabel ? <Badge variant="outline" className="text-on-surface-variant">Filtro: {selectedMemberLabel}</Badge> : null}
              <Badge variant="outline" className="text-on-surface-variant">Time: {contextLabel}</Badge>
              {!canManage ? <Badge variant="warning">Sem permissão para editar registros</Badge> : null}
            </div>
          </CardHeader>
        </Card>

        <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <MetricCard label="Registradas" value={doneCount} hint={`de ${expected.length} membro(s) esperados no dia`} icon={MessageSquareText} />
          <MetricCard label="Pendentes" value={pendingCount} hint={pendingCount > 0 ? "Membros ativos sem registro para a data" : "Todos os esperados já registraram"} icon={UserRound} />
          <MetricCard label="Ausências no dia" value={absentCount} hint="Folga/férias (não contam como pendência)" icon={CalendarDays} />
        </section>

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(320px,1fr)]">
          <div className="space-y-6">
            <Card className="border-outline-variant bg-surface-container-lowest">
              <CardHeader className="flex flex-col gap-2 md:flex-row md:items-start md:justify-between">
                <div>
                  <CardTitle>{view === "pending" ? "Pendentes do dia" : "Registros do dia"}</CardTitle>
                  <CardDescription>
                    {view === "pending"
                      ? "Membros esperados que ainda não registraram a daily nesta data."
                      : "Visualização compacta para leitura rápida em reunião."}
                  </CardDescription>
                </div>
                <p className="font-mono text-[12px] text-on-surface-variant">{selectedDate}</p>
              </CardHeader>
              <CardContent className="space-y-4">
                {view === "pending" ? (
                  !canManage ? (
                    <div className="rounded-md border border-outline-variant bg-surface-container-low p-5 text-sm text-on-surface-variant">
                      {visiblePending.length === 0
                        ? "Sua daily está em dia para a data selecionada."
                        : `Você ainda não registrou a daily em ${selectedDateLabel}.`}
                    </div>
                  ) : visiblePending.length === 0 ? (
                    <div className="rounded-md border border-outline-variant bg-surface-container-low p-5 text-sm text-on-surface-variant">
                      Nenhum pendente para os filtros atuais.
                    </div>
                  ) : (
                    <div className="grid gap-3 md:grid-cols-2">
                      {visiblePending.map((m) => (
                        <div key={m.id} className="flex items-center justify-between gap-3 rounded-md border border-outline-variant bg-surface-container-low p-4">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface-container-high text-[11px] font-semibold text-on-surface-variant">
                              {m.name.split(" ").slice(0, 2).map((p) => p[0]).join("").toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <p className="truncate text-[14px] font-medium text-on-surface">{m.name}</p>
                              <p className="text-[12px] text-on-surface-variant">Sem registro em {selectedDateLabel}</p>
                            </div>
                          </div>
                          {canManage ? <Button asChild size="sm" variant="outline"><Link href={withTeamContext(`/daily/new?teamMemberId=${m.id}&date=${selectedDate}`, teamId)}>Registrar</Link></Button> : null}
                        </div>
                      ))}
                    </div>
                  )
                ) : visibleEntries.length === 0 ? (
                  <div className="rounded-md border border-dashed border-outline-variant bg-surface-container-low/50 p-8 text-center">
                    <p className="text-sm font-medium text-on-surface">Nenhum registro encontrado</p>
                    <p className="mt-1 text-sm text-on-surface-variant">Ajuste os filtros ou registre a daily do time.</p>
                  </div>
                ) : (
                  <>
                    <div className="space-y-3 md:hidden">
                      {visibleEntries.map((entry) => {
                        const canEdit = canManage;
                        return (
                          <article key={entry.id} className="rounded-md border border-outline-variant bg-surface-container-low p-4">
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <p className="truncate text-[14px] font-semibold text-on-surface">{entry.teamMember.name}</p>
                                <p className="text-[12px] text-on-surface-variant">{entry.teamMember.roleTitle}</p>
                              </div>
                              {canEdit ? <Button asChild size="sm" variant="ghost"><Link href={withTeamContext(`/daily/${entry.id}/edit`, teamId)}>Editar</Link></Button> : null}
                            </div>
                            <div className="mt-3 space-y-2 text-[13px]">
                              <p><span className="font-semibold text-on-surface">Ontem:</span> <span className="text-on-surface-variant">{preview(entry.yesterday, 140)}</span></p>
                              <p><span className="font-semibold text-on-surface">Hoje:</span> <span className="text-on-surface-variant">{preview(entry.today, 140)}</span></p>
                              <p><span className="font-semibold text-on-surface">Impedimentos:</span> <span className={hasImpedimentText(entry.impediments) ? "text-warning font-medium" : "text-on-surface-variant"}>{preview(entry.impediments, 120)}</span></p>
                              <p><span className="font-semibold text-on-surface">Observações:</span> <span className="text-on-surface-variant">{preview(entry.notes, 120)}</span></p>
                            </div>
                          </article>
                        );
                      })}
                    </div>

                    <div className="hidden md:block">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Membro</TableHead>
                            <TableHead>Ontem</TableHead>
                            <TableHead>Hoje</TableHead>
                            <TableHead>Impedimentos</TableHead>
                            <TableHead>Observações</TableHead>
                            <TableHead className="text-right">Ações</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {visibleEntries.map((entry) => {
                            const canEdit = canManage;
                            return (
                              <TableRow key={entry.id} className="align-top">
                                <TableCell className="min-w-[180px]">
                                  <div>
                                    <p className="font-medium text-on-surface">{entry.teamMember.name}</p>
                                    <p className="text-[12px] text-on-surface-variant">{entry.teamMember.roleTitle}</p>
                                  </div>
                                </TableCell>
                                <TableCell className="text-on-surface-variant whitespace-normal">{preview(entry.yesterday, 110)}</TableCell>
                                <TableCell className="text-on-surface-variant whitespace-normal">{preview(entry.today, 110)}</TableCell>
                                <TableCell className={`whitespace-normal ${hasImpedimentText(entry.impediments) ? "text-warning" : "text-on-surface-variant"}`}>
                                  {preview(entry.impediments, 90)}
                                </TableCell>
                                <TableCell className="text-on-surface-variant whitespace-normal">{preview(entry.notes, 90)}</TableCell>
                                <TableCell className="text-right">
                                  {canEdit ? <Button asChild size="sm" variant="ghost"><Link href={withTeamContext(`/daily/${entry.id}/edit`, teamId)}>Editar</Link></Button> : <span className="text-[12px] text-on-surface-variant">—</span>}
                                </TableCell>
                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>

            {absentCount > 0 ? (
              <Card className="border-outline-variant bg-surface-container-lowest">
                <CardHeader>
                  <CardTitle className="text-[20px]">Ausências no dia (não contam como pendência)</CardTitle>
                  <CardDescription>Pessoas com folga/férias na data selecionada.</CardDescription>
                </CardHeader>
                <CardContent className="flex flex-wrap gap-2">
                  {absentMembers.map((m) => (
                    <Badge key={m.id} variant="secondary">
                      {m.name} • {m.absenceType === "VACATION" ? "Férias" : "Folga"}
                    </Badge>
                  ))}
                </CardContent>
              </Card>
            ) : null}
          </div>

          <div className="space-y-6">
            <Card className="border-outline-variant bg-surface-container-lowest">
              <CardHeader>
                <CardTitle className="text-[20px]">Impedimentos recentes</CardTitle>
                <CardDescription>Últimos registros com bloqueios informados.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {impedimentItems.length === 0 ? (
                  <p className="text-sm text-on-surface-variant">Nenhum impedimento recente.</p>
                ) : impedimentItems.map((entry) => (
                  <div key={entry.id} className="rounded-md border border-warning/30 bg-warning-container/20 p-3">
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-[13px] font-semibold text-on-surface">{canManage ? entry.teamMember.name : "Membro do time"}</p>
                      <span className="font-mono text-[11px] text-on-surface-variant">{entry.date.toISOString().slice(0, 10)}</span>
                    </div>
                    <p className="mt-1 text-[12px] leading-5 text-on-surface-variant">{preview(entry.impediments, 140)}</p>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card className="border-outline-variant bg-surface-container-lowest">
              <CardHeader>
                <CardTitle className="text-[20px]">Pendências na semana</CardTitle>
                <CardDescription>Contagem até {selectedDateLabel} (somente dias úteis).</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {pendingWeekByMember.length === 0 ? (
                  <p className="text-sm text-on-surface-variant">Sem pendências na semana até a data selecionada.</p>
                ) : pendingWeekByMember.slice(0, 8).map((m) => (
                  <div key={m.id} className="flex items-center justify-between gap-3 rounded-md border border-outline-variant bg-surface-container-low px-3 py-2">
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-medium text-on-surface">{m.name}</p>
                      <p className="text-[11px] text-on-surface-variant">{m.done}/{weekExpectedCount} dias registrados</p>
                    </div>
                    <Badge variant={m.missing >= 2 ? "warning" : "secondary"}>{m.missing} pend.</Badge>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card className="border-outline-variant bg-surface-container-low">
              <CardHeader className="pb-3">
                <CardTitle className="text-[18px]">Como usar na reunião</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm text-on-surface-variant">
                <p className="flex items-start gap-2"><AlertTriangle className="mt-0.5 h-4 w-4 text-warning" aria-hidden="true" /><span>Comece pelos <span className="font-medium text-on-surface">pendentes</span> e pelos <span className="font-medium text-on-surface">impedimentos</span>.</span></p>
                <p>Use o filtro por membro para aprofundar quando necessário.</p>
                <p>O cadastro aceita apenas dias úteis (segunda a sexta).</p>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
