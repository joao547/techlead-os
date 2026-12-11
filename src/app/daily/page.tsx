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

type Props = {
  searchParams?: Promise<{
    date?: string;
    memberId?: string;
    view?: string;
  }>;
};

function todayIsoUtc() {
  return new Date().toISOString().slice(0, 10);
}

function MetricCard({ label, value, hint, icon: Icon, tone = "default" }: { label: string; value: string; hint: string; icon: typeof CalendarDays; tone?: "default" | "warning" }) {
  return (
    <Card className={tone === "warning" ? "border-warning/50 bg-surface-container-lowest" : "border-outline-variant bg-surface-container-lowest"}>
      <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-3">
        <CardDescription className={tone === "warning" ? "text-[13px] font-semibold text-on-warning-container" : "text-[13px] font-semibold text-on-surface-variant"}>{label}</CardDescription>
        <span className={tone === "warning" ? "inline-flex h-8 w-8 items-center justify-center rounded-md bg-warning-container text-warning" : "inline-flex h-8 w-8 items-center justify-center rounded-md bg-surface-container-low text-primary"}>
          <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
      </CardHeader>
      <CardContent>
        <p className="font-display text-[32px] font-bold leading-10 tracking-[-0.5px] text-on-surface">{value}</p>
        <p className={tone === "warning" ? "mt-2 text-[13px] leading-5 text-on-warning-container" : "mt-2 text-[13px] leading-5 text-on-surface-variant"}>{hint}</p>
      </CardContent>
    </Card>
  );
}

function BulletText({ text, empty }: { text: string | null | undefined; empty: string }) {
  const items = (text ?? "")
    .split(/\r?\n/)
    .map((l) => l.replace(/^\s*[-*•]\s+/, "").trim())
    .filter(Boolean);
  if (items.length === 0) return <p className="mt-1 text-sm text-on-surface-variant">{empty}</p>;
  if (items.length === 1) return <p className="mt-1 whitespace-pre-wrap text-sm text-on-surface">{items[0]}</p>;
  return (
    <ul className="mt-2 space-y-1.5">
      {items.map((item, idx) => (
        <li key={`${idx}-${item.slice(0, 20)}`} className="flex items-start gap-2 text-sm text-on-surface">
          <span className="mt-[2px] text-on-surface-variant">•</span>
          <span className="min-w-0 break-words">{item}</span>
        </li>
      ))}
    </ul>
  );
}

export default async function DailyPage({ searchParams }: Props) {
  const session = await getServerAuthSession();
  if (!session?.user) redirect("/login");

  const canManage = hasRole(session, ["TECH_LEAD"]);
  const sp = (await searchParams) ?? {};
  const today = todayIsoUtc();
  const selectedDate = typeof sp.date === "string" && isIsoDate(sp.date) ? sp.date : today;
  const view = sp.view === "person" ? "person" : "day";

  const ownMember = await prisma.teamMember.findFirst({
    where: { userId: session.user.id },
    select: { id: true, name: true },
  });

  if (!canManage && !ownMember) {
    return (
      <AppShell
        title="Daily"
        description="Acompanhe o que foi feito, o que será feito e os impedimentos do time."
        role={session.user.role}
        userName={session.user.name}
        userEmail={session.user.email}
      >
        <Card>
          <CardHeader>
            <CardTitle>Vínculo de usuário não encontrado</CardTitle>
            <CardDescription>Seu usuário não está vinculado a um membro do time. Peça a um Tech Lead para ajustar seu cadastro.</CardDescription>
          </CardHeader>
        </Card>
      </AppShell>
    );
  }

  const members = canManage
    ? await prisma.teamMember.findMany({ orderBy: [{ status: "asc" }, { name: "asc" }], select: { id: true, name: true, status: true } })
    : ownMember
      ? [{ id: ownMember.id, name: ownMember.name, status: "ACTIVE" as const }]
      : [];

  const selectedMemberId = canManage
    ? (typeof sp.memberId === "string" && sp.memberId ? sp.memberId : (view === "person" ? (members[0]?.id ?? "") : ""))
    : (ownMember?.id ?? "");

  const dayWhere = {
    date: toDateOnlyUtc(selectedDate),
    ...(selectedMemberId ? { teamMemberId: selectedMemberId } : {}),
    ...(!canManage && ownMember ? { teamMemberId: ownMember.id } : {}),
  };

  const personWhere = selectedMemberId
    ? { teamMemberId: selectedMemberId, ...(!canManage && ownMember ? { teamMemberId: ownMember.id } : {}) }
    : { teamMemberId: "__none__" };

  const needsDayClassification = view === "day";

  const [
    dayEntries,
    personEntries,
    todayEntries,
    weekEntries,
    activeMembersCount,
    activeMembersForDaily,
    registeredDayEntries,
    ownDayAbsence,
  ] = await Promise.all([
    prisma.dailyEntry.findMany({
      where: dayWhere,
      include: { teamMember: true },
      orderBy: [{ teamMember: { name: "asc" } }],
    }),
    view === "person" && selectedMemberId
      ? prisma.dailyEntry.findMany({
          where: personWhere,
          include: { teamMember: true },
          orderBy: [{ date: "desc" }],
          take: 60,
        })
      : Promise.resolve([]),
    prisma.dailyEntry.findMany({
      where: {
        date: toDateOnlyUtc(today),
        ...(!canManage && ownMember ? { teamMemberId: ownMember.id } : {}),
      },
      include: { teamMember: true },
      orderBy: [{ teamMember: { name: "asc" } }],
    }),
    (() => {
      const { start, end } = getBusinessWeekRange(today);
      return prisma.dailyEntry.findMany({
        where: {
          date: { gte: toDateOnlyUtc(start), lte: toDateOnlyUtc(end) },
          ...(!canManage && ownMember ? { teamMemberId: ownMember.id } : {}),
        },
        select: { id: true, date: true, teamMemberId: true },
      });
    })(),
    canManage ? prisma.teamMember.count({ where: { status: "ACTIVE" } }) : (ownMember ? 1 : 0),
    canManage && needsDayClassification
      ? prisma.teamMember.findMany({
          where: { status: "ACTIVE" },
          select: { id: true, name: true },
          orderBy: { name: "asc" },
        })
      : Promise.resolve([] as DailyMemberRef[]),
    canManage && needsDayClassification
      ? prisma.dailyEntry.findMany({
          where: { date: toDateOnlyUtc(selectedDate) },
          select: { teamMemberId: true },
        })
      : Promise.resolve([] as { teamMemberId: string }[]),
    !canManage && ownMember && needsDayClassification
      ? prisma.memberUnavailability.findFirst({
          where: {
            teamMemberId: ownMember.id,
            startDate: { lte: toDateOnlyUtc(selectedDate) },
            endDate: { gte: toDateOnlyUtc(selectedDate) },
            type: { in: ["DAY_OFF", "VACATION"] },
          },
          select: { id: true },
        })
      : Promise.resolve(null),
  ]);

  const dayAbsences =
    canManage && needsDayClassification && activeMembersForDaily.length > 0
      ? await prisma.memberUnavailability.findMany({
          where: {
            teamMemberId: { in: activeMembersForDaily.map((m) => m.id) },
            startDate: { lte: toDateOnlyUtc(selectedDate) },
            endDate: { gte: toDateOnlyUtc(selectedDate) },
            type: { in: ["DAY_OFF", "VACATION"] },
          },
          select: { teamMemberId: true },
        })
      : [];

  const dayClassification =
    canManage && needsDayClassification
      ? classifyDailyDay({
          dateIso: selectedDate,
          activeMembers: activeMembersForDaily,
          registeredMemberIds: registeredDayEntries.map((e) => e.teamMemberId),
          absentMemberIds: dayAbsences.map((a) => a.teamMemberId),
        })
      : null;

  const ownDayStatus =
    !canManage && needsDayClassification && ownMember
      ? !isBusinessDay(selectedDate)
        ? { label: "Dia não útil", variant: "secondary" as const }
        : ownDayAbsence
          ? { label: "Ausente (folga/férias)", variant: "muted" as const }
          : dayEntries.length > 0
            ? { label: "Registrado", variant: "success" as const }
            : { label: "Pendente", variant: "warning" as const }
      : null;

  const todayImpediments = todayEntries.filter((e) => hasImpedimentText(e.impediments));
  const selectedDayImpediments = dayEntries.filter((e) => hasImpedimentText(e.impediments));
  const businessDaysElapsed = countBusinessDaysUpTo(today);
  const expectedWeek = Math.max(activeMembersCount * businessDaysElapsed, 1);
  const participation = Math.round((weekEntries.length / expectedWeek) * 100);

  const baseParams = new URLSearchParams();
  baseParams.set("date", selectedDate);
  baseParams.set("view", view);
  if (selectedMemberId) baseParams.set("memberId", selectedMemberId);

  const dayViewHref = (() => { const p = new URLSearchParams(baseParams); p.set("view", "day"); return `/daily?${p.toString()}`; })();
  const personViewHref = (() => { const p = new URLSearchParams(baseParams); p.set("view", "person"); return `/daily?${p.toString()}`; })();

  return (
    <AppShell
      title="Daily do time"
      description="Acompanhe o andamento diário, bloqueios reportados e participação em dias úteis (seg a sex)."
      role={session.user.role}
      userName={session.user.name}
      userEmail={session.user.email}
      actions={canManage ? <Button asChild><Link href="/daily/new">Registrar daily</Link></Button> : undefined}
    >
      <div className="grid gap-4 md:grid-cols-3">
        <MetricCard label="Dailies registradas hoje" value={String(todayEntries.length)} hint={isBusinessDay(today) ? `De ${activeMembersCount} membro(s) ativo(s) em ${formatDateBr(toDateOnlyUtc(today))}.` : "Hoje não é dia útil."} icon={MessageSquareText} />
        <MetricCard label="Pessoas com impedimento hoje" value={String(todayImpediments.length)} hint="Bloqueios reportados na data de hoje." icon={AlertTriangle} tone="warning" />
        <MetricCard label="Participação da semana" value={`${Math.min(participation, 999)}%`} hint={`${weekEntries.length} registro(s) em ${activeMembersCount} membro(s) ativo(s) x ${businessDaysElapsed} dia(s) útil(is).`} icon={CalendarDays} />
      </div>

      {selectedDayImpediments.length > 0 ? (
        <div role="status" className="flex items-start gap-3 rounded-md border border-warning/50 bg-warning-container/30 p-4 text-on-warning-container">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-warning" aria-hidden="true" />
          <p className="text-sm">
            <span className="font-semibold">Impedimentos em {formatDateBr(toDateOnlyUtc(selectedDate))}:</span>{" "}
            {selectedDayImpediments.map((e) => `${e.teamMember.name}`).join(", ")}.
          </p>
        </div>
      ) : null}

      <Card className="border-outline-variant bg-surface-container-lowest">
        <CardHeader className="border-b border-outline-variant">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <CardTitle>Registros da daily</CardTitle>
              <CardDescription>Visualize por dia ou por pessoa. Apenas dias úteis (segunda a sexta).</CardDescription>
            </div>
            <div className="flex items-center gap-2 rounded-md border border-outline-variant bg-surface-container-low p-1">
              <Button asChild variant={view === "day" ? "secondary" : "ghost"} size="sm"><Link href={dayViewHref}>Visão por dia</Link></Button>
              <Button asChild variant={view === "person" ? "secondary" : "ghost"} size="sm"><Link href={personViewHref}>Visão por pessoa</Link></Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-4 space-y-4">
          <form className="grid gap-3 md:grid-cols-[220px_minmax(0,1fr)_auto_auto] md:items-end">
            <input type="hidden" name="view" value={view} />
            <div className="space-y-2">
              <Label htmlFor="date">Data</Label>
              <Input id="date" name="date" type="date" defaultValue={selectedDate} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="memberId">Membro</Label>
              {canManage ? (
                <Select id="memberId" name="memberId" defaultValue={selectedMemberId}>
                  <option value="">Todos os membros</option>
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>{m.name}{m.status === "INACTIVE" ? " (Inativo)" : ""}</option>
                  ))}
                </Select>
              ) : (
                <>
                  <input type="hidden" name="memberId" value={selectedMemberId} />
                  <Input id="memberId-display" value={ownMember?.name ?? ""} disabled readOnly />
                </>
              )}
            </div>
            <Button type="submit" variant="secondary">Filtrar</Button>
            <Button asChild variant="ghost"><Link href="/daily">Limpar</Link></Button>
          </form>

          {view === "day" ? (
            <div className="space-y-4">
              {canManage && dayClassification ? (
                <div className="rounded-md border border-outline-variant bg-surface-container-lowest px-4 py-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-on-surface">Pendentes da daily</p>
                      <p className="mt-0.5 text-[12px] text-on-surface-variant">Visão geral do time no dia.</p>
                    </div>
                    {dayClassification.isBusinessDay ? (
                      <Badge variant={dayClassification.pending.length > 0 ? "warning" : "success"}>
                        Registraram {dayClassification.registered.length} de {dayClassification.expected.length} esperado(s)
                      </Badge>
                    ) : (
                      <Badge variant="secondary">Dia não útil</Badge>
                    )}
                  </div>

                  {!dayClassification.isBusinessDay ? (
                    <p className="mt-3 text-sm text-on-surface-variant">Dia não útil (sem daily obrigatória).</p>
                  ) : (
                    <>
                      <p className="mt-2 text-[12px] text-on-surface-variant">(esperados = ativos não ausentes por folga/férias)</p>
                      {dayClassification.pending.length === 0 ? (
                        dayClassification.expected.length > 0 ? (
                          <p className="mt-3 text-sm font-medium text-on-surface">Todos registraram.</p>
                        ) : (
                          <p className="mt-3 text-sm text-on-surface-variant">Nenhum membro ativo esperado para este dia.</p>
                        )
                      ) : (
                        <div className="mt-3">
                          <p className="text-[12px] font-semibold text-on-warning-container">Pendentes ({dayClassification.pending.length})</p>
                          <ul className="mt-1 flex flex-wrap gap-2">
                            {dayClassification.pending.map((member) => (
                              <li key={member.id}><Badge variant="warning">{member.name}</Badge></li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {dayClassification.absent.length > 0 ? (
                        <div className="mt-3">
                          <p className="text-[12px] font-semibold text-on-surface-variant">Ausentes — folga/férias ({dayClassification.absent.length})</p>
                          <ul className="mt-1 flex flex-wrap gap-2">
                            {dayClassification.absent.map((member) => (
                              <li key={member.id}><Badge variant="muted">{member.name}</Badge></li>
                            ))}
                          </ul>
                        </div>
                      ) : null}
                    </>
                  )}
                </div>
              ) : null}

              {!canManage && ownDayStatus ? (
                <div className="rounded-md border border-outline-variant bg-surface-container-lowest px-4 py-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-on-surface">Seu status na daily</p>
                      <p className="mt-0.5 text-[12px] text-on-surface-variant">Somente o seu status é exibido.</p>
                    </div>
                    <Badge variant={ownDayStatus.variant}>{ownDayStatus.label}</Badge>
                  </div>
                </div>
              ) : null}

              <div className="rounded-md border border-outline-variant bg-surface-container-low px-4 py-3">
                <p className="text-sm font-medium text-on-surface">Resumo de impedimentos — {formatDateBr(toDateOnlyUtc(selectedDate))}</p>
                {selectedDayImpediments.length === 0 ? (
                  <p className="mt-1 text-sm text-on-surface-variant">Nenhum impedimento registrado neste dia.</p>
                ) : (
                  <ul className="mt-2 space-y-1 text-sm text-on-surface-variant">
                    {selectedDayImpediments.map((entry) => (
                      <li key={entry.id}><span className="font-medium text-on-surface">{entry.teamMember.name}:</span> {entry.impediments}</li>
                    ))}
                  </ul>
                )}
              </div>

              {dayEntries.length === 0 ? (
                <div className="rounded-lg border border-dashed border-outline-variant bg-surface-container-low/40 p-8 text-center">
                  <p className="text-sm font-medium text-on-surface">Nenhuma daily encontrada para os filtros selecionados.</p>
                  <p className="mt-1 text-sm text-on-surface-variant">{canManage ? "Registre a daily do time para iniciar o acompanhamento." : "Quando houver registro, ele aparecerá aqui."}</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {dayEntries.map((entry) => {
                    const hasImp = hasImpedimentText(entry.impediments);
                    return (
                      <Card key={entry.id} className={hasImp ? "border-warning/50 bg-surface-container-lowest" : "border-outline-variant bg-surface-container-lowest"}>
                        <CardHeader className="pb-3">
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="flex items-start gap-3">
                              <span className={hasImp ? "mt-0.5 inline-flex h-9 w-9 items-center justify-center rounded-full bg-warning-container text-on-warning-container text-xs font-semibold" : "mt-0.5 inline-flex h-9 w-9 items-center justify-center rounded-full bg-surface-container-high text-on-surface-variant text-xs font-semibold"}>
                                {entry.teamMember.name.split(/\s+/).slice(0,2).map((p)=>p[0]?.toUpperCase()).join("")}
                              </span>
                              <div>
                                <CardTitle className="text-[18px] flex items-center gap-2"><UserRound className="h-4 w-4 text-primary" />{entry.teamMember.name}</CardTitle>
                                <CardDescription>{entry.teamMember.roleTitle} • {formatDateBr(entry.date)}</CardDescription>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              {hasImp ? <Badge variant="warning">Com impedimento</Badge> : <Badge variant="secondary">Sem impedimento</Badge>}
                              {canManage ? <Button asChild variant="outline" size="sm"><Link href={`/daily/${entry.id}/edit`}>Editar</Link></Button> : null}
                            </div>
                          </div>
                        </CardHeader>
                        <CardContent className="grid gap-4 md:grid-cols-2">
                          <div>
                            <p className="text-[12px] font-semibold tracking-[0.2px] text-on-surface-variant">O que fiz ontem</p>
                            <BulletText text={entry.yesterday} empty="Sem registro." />
                          </div>
                          <div>
                            <p className="text-[12px] font-semibold tracking-[0.2px] text-on-surface-variant">O que vou fazer hoje</p>
                            <BulletText text={entry.today} empty="Sem registro." />
                          </div>
                          <div className={hasImp ? "rounded-md bg-warning-container/20 p-3 md:col-span-1" : ""}>
                            <p className="text-[12px] font-semibold tracking-[0.2px] text-on-surface-variant">Impedimentos</p>
                            <BulletText text={entry.impediments} empty="Nenhum impedimenão informado." />
                          </div>
                          <div>
                            <p className="text-[12px] font-semibold tracking-[0.2px] text-on-surface-variant">Observações</p>
                            <BulletText text={entry.notes} empty="Sem observalues." />
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {!selectedMemberId ? (
                <div className="rounded-lg border border-dashed border-outline-variant bg-surface-container-low/40 p-8 text-center">
                  <p className="text-sm font-medium text-on-surface">Selecione uma pessoa para ver o histórico.</p>
                </div>
              ) : personEntries.length === 0 ? (
                <div className="rounded-lg border border-dashed border-outline-variant bg-surface-container-low/40 p-8 text-center">
                  <p className="text-sm font-medium text-on-surface">Nenhum registro encontrado para esta pessoa.</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Data</TableHead>
                      <TableHead>Pessoa</TableHead>
                      <TableHead>Ontem</TableHead>
                      <TableHead>Hoje</TableHead>
                      <TableHead>Impedimento</TableHead>
                      <TableHead className="text-right">Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {personEntries.map((entry) => (
                      <TableRow key={entry.id}>
                        <TableCell className="font-mono text-[12px]">{formatDateBr(entry.date)}</TableCell>
                        <TableCell className="font-medium">{entry.teamMember.name}</TableCell>
                        <TableCell className="max-w-[260px] truncate text-on-surface-variant" title={entry.yesterday}>{entry.yesterday}</TableCell>
                        <TableCell className="max-w-[260px] truncate text-on-surface-variant" title={entry.today}>{entry.today}</TableCell>
                        <TableCell className="max-w-[260px] truncate text-on-surface-variant" title={entry.impediments ?? ""}>{entry.impediments?.trim() || "—"}</TableCell>
                        <TableCell className="text-right">{canManage ? <Button asChild variant="outline" size="sm"><Link href={`/daily/${entry.id}/edit`}>Editar</Link></Button> : <span className="text-xs text-on-surface-variant">Somente leitura</span>}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </AppShell>
  );
}
