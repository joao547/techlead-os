import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, CalendarDays, ClipboardList, Settings, Users } from "lucide-react";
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
    { label: "Pessoas cadastradas", value: membersCount, hint: `${activeMembersCount} ativas` },
    { label: "Indisponibilidades", value: unavailabilitiesCount, hint: "Folgas e férias registradas" },
    { label: "Atividades", value: activitiesCount, hint: "Itens em acompanhamento" },
  ];

  return (
    <AppShell
      title="Dashboard"
      description="Visão geral do MVP para gestão do time e acompanhamento de atividades."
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
        {cards.map((card) => (
          <Card key={card.label}>
            <CardHeader className="pb-3">
              <CardDescription>{card.label}</CardDescription>
              <CardTitle className="text-3xl">{card.value}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">{card.hint}</p>
            </CardContent>
          </Card>
        ))}
      </section>

      <section className="grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle>Módulos do MVP</CardTitle>
            <CardDescription>Acesse as áreas principais do sistema.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 md:grid-cols-2">
            <Link href="/team-members" className="group rounded-xl border bg-white p-4 transition hover:border-primary/30 hover:bg-blue-50/40">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 font-medium text-slate-900"><Users className="h-4 w-4 text-primary" />Pessoas</div>
                  <p className="mt-1 text-sm text-muted-foreground">Cadastro de membros, função e status.</p>
                </div>
                <ArrowRight className="h-4 w-4 text-slate-400 transition group-hover:text-primary" />
              </div>
            </Link>
            <Link href="/unavailabilities" className="group rounded-xl border bg-white p-4 transition hover:border-primary/30 hover:bg-blue-50/40">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 font-medium text-slate-900"><CalendarDays className="h-4 w-4 text-primary" />Indisponibilidades</div>
                  <p className="mt-1 text-sm text-muted-foreground">Folgas e férias por pessoa.</p>
                </div>
                <ArrowRight className="h-4 w-4 text-slate-400 transition group-hover:text-primary" />
              </div>
            </Link>
            <Link href="/activities" className="group rounded-xl border bg-white p-4 transition hover:border-primary/30 hover:bg-blue-50/40">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 font-medium text-slate-900"><ClipboardList className="h-4 w-4 text-primary" />Atividades</div>
                  <p className="mt-1 text-sm text-muted-foreground">Prazos, responsáveis e observações.</p>
                </div>
                <ArrowRight className="h-4 w-4 text-slate-400 transition group-hover:text-primary" />
              </div>
            </Link>
            {isTechLead ? (
              <Link href="/admin/settings" className="group rounded-xl border bg-white p-4 transition hover:border-primary/30 hover:bg-blue-50/40">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 font-medium text-slate-900"><Settings className="h-4 w-4 text-primary" />Configurações</div>
                    <p className="mt-1 text-sm text-muted-foreground">Ajuste o limite de alerta de proximidade.</p>
                  </div>
                  <ArrowRight className="h-4 w-4 text-slate-400 transition group-hover:text-primary" />
                </div>
              </Link>
            ) : (
              <div className="rounded-xl border bg-slate-50 p-4">
                <div className="flex items-center gap-2 font-medium text-slate-900"><Settings className="h-4 w-4 text-slate-500" />Configurações</div>
                <p className="mt-1 text-sm text-muted-foreground">Disponível apenas para perfil Tech Lead.</p>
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
            <div className="space-y-2 text-sm text-slate-700">
              <p><span className="font-medium">Tech Lead:</span> cadastra pessoas, indisponibilidades, atividades e configurações.</p>
              <p><span className="font-medium">Desenvolvedor:</span> consulta as informações do time e atividades (somente leitura).</p>
            </div>
            {!isTechLead ? (
              <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                Seu perfil está em modo somente leitura no MVP.
              </p>
            ) : null}
          </CardContent>
        </Card>
      </section>
    </AppShell>
  );
}
