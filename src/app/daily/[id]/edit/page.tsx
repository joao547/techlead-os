import { notFound, redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { getServerAuthSession } from "@/lib/auth";
import { requireRole } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";
import { updateDailyEntryAction } from "../../actions";
import { DailyEntryForm } from "../../_components/DailyEntryForm";

type Props = { params: Promise<{ id: string }> };

export default async function EditDailyEntryPage({ params }: Props) {
  const session = await getServerAuthSession();
  if (!session?.user) redirect("/login");
  try {
    requireRole(session, ["TECH_LEAD"]);
  } catch {
    redirect("/forbidden");
  }

  const { id } = await params;
  const [entry, teamMembers] = await Promise.all([
    prisma.dailyEntry.findUnique({ where: { id } }),
    prisma.teamMember.findMany({ orderBy: [{ status: "asc" }, { name: "asc" }] }),
  ]);
  if (!entry) notFound();

  const action = updateDailyEntryAction.bind(null, entry.id);

  return (
    <AppShell
      title="Editar daily"
      description="Atualize o registro da daily."
      role={session.user.role}
      userName={session.user.name}
      userEmail={session.user.email}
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
