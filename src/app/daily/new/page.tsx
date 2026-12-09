import Link from "next/link";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { getServerAuthSession } from "@/lib/auth";
import { requireRole } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";
import { createDailyEntryAction } from "../actions";
import { DailyEntryForm } from "../_components/DailyEntryForm";

export default async function NewDailyEntryPage() {
  const session = await getServerAuthSession();
  if (!session?.user) redirect("/login");
  try {
    requireRole(session, ["TECH_LEAD"]);
  } catch {
    redirect("/forbidden");
  }

  const teamMembers = await prisma.teamMember.findMany({ orderBy: [{ status: "asc" }, { name: "asc" }] });
  const today = new Date().toISOString().slice(0, 10);

  return (
    <AppShell
      title="Nova daily"
      description="Registre a daily de um membro do time."
      role={session.user.role}
      userName={session.user.name}
      userEmail={session.user.email}
      actions={<Link href="/daily" className="text-sm font-medium text-primary hover:underline">Voltar para daily</Link>}
    >
      <DailyEntryForm
        action={createDailyEntryAction}
        submitLabel="Salvar daily"
        teamMembers={teamMembers}
        defaultValues={{ teamMemberId: "", date: today, yesterday: "", today: "", impediments: "", notes: "" }}
      />
    </AppShell>
  );
}
