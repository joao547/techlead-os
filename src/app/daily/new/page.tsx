import Link from "next/link";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { getServerAuthSession } from "@/lib/auth";
import { requireRole } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";
import { resolveTeamContext } from "@/lib/team-data";
import { withTeamContext } from "@/lib/team-context";
import { createDailyEntryAction } from "../actions";
import { DailyEntryForm } from "../_components/DailyEntryForm";

type Props = { searchParams?: Promise<{ teamId?: string; teamMemberId?: string; date?: string }> };

export default async function NewDailyEntryPage({ searchParams }: Props) {
  const session = await getServerAuthSession();
  if (!session?.user) redirect("/login");
  try {
    requireRole(session, ["TECH_LEAD"]);
  } catch {
    redirect("/forbidden");
  }

  const sp = (await searchParams) ?? {};
  const { teamId, teams } = await resolveTeamContext(sp);
  const teamMembers = await prisma.teamMember.findMany({
    where: teamId ? { teamId } : undefined,
    orderBy: [{ status: "asc" }, { name: "asc" }],
  });
  const today = new Date().toISOString().slice(0, 10);
  const preselectedMemberId = teamMembers.some((m) => m.id === sp.teamMemberId) ? (sp.teamMemberId as string) : "";
  const preselectedDate = typeof sp.date === "string" ? sp.date : today;

  return (
    <AppShell
      title="Nova daily"
      description="Registre a daily de um membro do time."
      role={session.user.role}
      userName={session.user.name}
      userEmail={session.user.email}
      teams={teams}
      selectedTeamId={teamId}
      actions={<Link href={withTeamContext("/daily", teamId)} className="text-sm font-medium text-primary hover:underline">Voltar para daily</Link>}
    >
      <DailyEntryForm
        action={createDailyEntryAction}
        submitLabel="Salvar daily"
        teamMembers={teamMembers}
        defaultValues={{ teamMemberId: preselectedMemberId, date: preselectedDate, yesterday: "", today: "", impediments: "", notes: "" }}
      />
    </AppShell>
  );
}
