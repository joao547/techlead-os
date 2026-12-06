import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, CalendarDays, ClipboardList, Settings, Users, CircleAlert } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getServerAuthSession } from "@/lib/auth";
import { hasRole } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";

export default async function DashboardPage() {
  const session = await getServerAuthSession();
  if (!session?.user) redirect("/login");

  const isTechLead = hasRole(session, ["TECH_LEAD"]);
  const [membersCount, activeMembersCount, unavailabilitiesCount, activitiesCount] = await Promise.all([
    prisma.teamMember.count(),
    prisma.teamMember.count({ where: { status: "ACTIVE" } }),
    prisma.memberUnavailability.count(),
    prisma.activity.count(),
  ]);

  const cards = [
    { label: "Membros do time", value: membersCount, hint: `${activeMembersCount} ativos no time`, icon: Users },
    { label: "Indisponibilidades", value: unavailabilitiesCount, hint: "Folgas e férias registradas", icon: CalendarDays },
    { label: "Atividades", value: activitiesCount, hint: "Itens em acompanhamento", icon: ClipboardList },
  ];

  return (
    <AppShell
      title="Visão geral"
      description="Acompanhe o time, indisponibilidades e o quadro de atividades em um só lugar."
      role={session.user.role}
      userName={session.user.name}
      userEmail={session.user.email}
      actions={
        isTechLead ? (
          <Button asChild className="hidden sm:inline-flex">
            <Link href="/activities/new">Nova atividade</Link>
          </Button>
        ) : undefined
      }
    >
      <section className="grid gap-4 md:grid-cols-3">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <Card key={card.label} className="overflow-hidden">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-3">
                  <CardDescription className="text-[13px] font-medium text-on-surface-variant">{card.label}</CardDescription>
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-md bg-surface-container-low border border-outline-variant text-primary">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                </div>
                <CardTitle className="font-display text-[36px] leading-[44px] tracking-[-0.5px] text-on-surface">{card.value}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-on-surface-variant">{card.hint}</p>
              </CardContent>
            </Card>
          );
        })}
      </section>

      <section className="grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle>Módulos</CardTitle>
            <CardDescription>Acesse as áreas principais do sistema.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 md:grid-cols-2">
            <Link href="/team-members" className="group rounded-lg border border-outline-variant bg-surface-container-lowest p-4 transition-colors duration-150 hover:bg-surface-container-low">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 text-[15px] font-semibold text-on-surface"><Users className="h-4 w-4 text-primary" />Time e férias</div>
                  <p className="mt-1 text-sm leading-5 text-on-surface-variant">Cadastro de membros, funções, status e períodos de indisponibilidade.</p>
                </div>
                <ArrowRight className="h-4 w-4 text-outline transition-colors group-hover:text-primary" />
              </div>
            </Link>
            <Link href="/activities" className="group rounded-lg border border-outline-variant bg-surface-container-lowest p-4 transition-colors duration-150 hover:bg-surface-container-low">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 text-[15px] font-semibold text-on-surface"><ClipboardList className="h-4 w-4 text-primary" />Quadro de atividades</div>
                  <p className="mt-1 text-sm leading-5 text-on-surface-variant">Prazos, responsáveis, status e observações.</p>
                </div>
                <ArrowRight className="h-4 w-4 text-outline transition-colors group-hover:text-primary" />
              </div>
            </Link>
            <Link href="/unavailabilities" className="group rounded-lg border border-outline-variant bg-surface-container-lowest p-4 transition-colors duration-150 hover:bg-surface-container-low">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 text-[15px] font-semibold text-on-surface"><CalendarDays className="h-4 w-4 text-primary" />Calendário de férias</div>
                  <p className="mt-1 text-sm leading-5 text-on-surface-variant">Visualize e registre folgas/férias por pessoa.</p>
                </div>
                <ArrowRight className="h-4 w-4 text-outline transition-colors group-hover:text-primary" />
              </div>
            </Link>
            {isTechLead ? (
              <Link href="/admin/settings" className="group rounded-lg border border-outline-variant bg-surface-container-lowest p-4 transition-colors duration-150 hover:bg-surface-container-low">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-[15px] font-semibold text-on-surface"><Settings className="h-4 w-4 text-primary" />Configurações</div>
                    <p className="mt-1 text-sm leading-5 text-on-surface-variant">Ajuste o limite de alerta de proximidade.</p>
                  </div>
                  <ArrowRight className="h-4 w-4 text-outline transition-colors group-hover:text-primary" />
                </div>
              </Link>
            ) : (
              <div className="rounded-lg border border-outline-variant bg-surface-container-low p-4">
                <div className="flex items-center gap-2 text-[15px] font-semibold text-on-surface"><Settings className="h-4 w-4 text-on-surface-variant" />Configurações</div>
                <p className="mt-1 text-sm leading-5 text-on-surface-variant">Disponível apenas para perfil Tech Lead.</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Seu acesso</CardTitle>
            <CardDescription>Permissões do perfil autenticado.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Badge variant={isTechLead ? "default" : "secondary"}>{isTechLead ? "Tech Lead" : "Desenvolvedor"}</Badge>
            </div>
            <div className="space-y-3 text-sm text-on-surface-variant">
              <p><span className="font-semibold text-on-surface">Tech Lead:</span> gerencia time, indisponibilidades, atividades e configurações.</p>
              <p><span className="font-semibold text-on-surface">Desenvolvedor:</span> consulta as informações do time e atividades (somente leitura).</p>
            </div>
            {!isTechLead ? (
              <div className="rounded-md border border-[#FCD34D] bg-warning-container p-3 text-sm text-on-warning-container">
                <div className="flex items-start gap-2">
                  <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>Seu perfil está em modo somente leitura no MVP.</span>
                </div>
              </div>
            ) : (
              <div className="rounded-md border border-outline-variant bg-surface-container-low p-3 text-sm text-on-surface-variant">
                Alertas de conflito são informativos e não bloqueiam o salvamento.
              </div>
            )}
          </CardContent>
        </Card>
      </section>
    </AppShell>
  );
}
