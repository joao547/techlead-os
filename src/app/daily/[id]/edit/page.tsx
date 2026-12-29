import { notFound, redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { getServerAuthSession } from "@/lib/auth";
import { requireRole } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";
import { resolveTeamContext } from "@/lib/team-data";
import { withTeamContext } from "@/lib/team-context";
import Link from "next/link";
import { updateDailyEntryAction } from "../../actions";
import { DailyEntryForm } from "../../_components/DailyEntryForm";

type Props = { params: Promise<{ id: string }>; searchParams?: Promise<{ teamId?: string }> };

export default async function EditDailyEntryPage({ params, searchParams }: Props) {
  const session = await getServerAuthSession();
  if (!session?.user) redirect("/login");
  try {
    requireRole(session, ["TECH_LEAD"]);
  } catch {
    redirect("/forbidden");
  }

  const { id } = await params;
  const [{ teamId, teams }, entry] = await Promise.all([
    resolveTeamContext((await searchParams) ?? {}),
    prisma.dailyEntry.findUnique({ where: { id } }),
  ]);
  if (!entry) notFound();

  const teamMembers = await prisma.teamMember.findMany({
    where: teamId ? { OR: [{ teamId }, { id: entry.teamMemberId }] } : undefined,
    orderBy: [{ status: "asc" }, { name: "asc" }],
  });

  const action = updateDailyEntryAction.bind(null, entry.id);

  return (
    <AppShell
      title="Editar daily"
      description="Atualize o registro da daily."
      role={session.user.role}
      userName={session.user.name}
      userEmail={session.user.email}
      teams={teams}
      selectedTeamId={teamId}
      actions={<Link href={withTeamContext("/daily", teamId)} className="text-sm font-medium text-primary hover:underline">Voltar para daily</Link>}
    >
      <DailyEntryForm
        action={action}
        submitLabel="Salvar alterações"
        isEdit
        teamMembers={teamMembers}
        defaultValues={{
          teamMemberId: entry.teamMemberId,
          date: entry.date.toISOString().slice(0, 10),
          yesterday: entry.yesterday,
          today: entry.today,
          impediments: entry.impediments ?? "",
          notes: entry.notes ?? "",
        }}
      />
    </AppShell>
  );
}
