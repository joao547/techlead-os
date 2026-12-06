import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, ClipboardPenLine } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { getServerAuthSession } from "@/lib/auth";
import { requireRole } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";
import { updateActivityAction } from "../../actions";
import { ActivityForm } from "../../_components/ActivityForm";

type Props = { params: Promise<{ id: string }> };

function toDateInputValue(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export default async function EditActivityPage({ params }: Props) {
  const session = await getServerAuthSession();
  if (!session?.user) redirect("/login");
  try {
    requireRole(session, ["TECH_LEAD"]);
  } catch {
    redirect("/forbidden");
  }

  const { id } = await params;
  const [activity, teamMembers] = await Promise.all([
    prisma.activity.findUnique({ where: { id } }),
    prisma.teamMember.findMany({ orderBy: [{ status: "asc" }, { name: "asc" }] }),
  ]);
  if (!activity) notFound();

  const action = updateActivityAction.bind(null, activity.id);

  return (
    <AppShell
      title="Editar atividade"
      description="Atualize responsável, prazo, status e observações."
      role={session.user.role}
      userName={session.user.name}
      userEmail={session.user.email}
      actions={<Button asChild variant="outline"><Link href="/activities"><ArrowLeft className="h-4 w-4" />Voltar ao quadro</Link></Button>}
    >
      <div className="mx-auto w-full max-w-5xl">
        <div className="mb-6 flex items-start gap-3">
          <span className="mt-0.5 inline-flex h-9 w-9 items-center justify-center rounded-md bg-surface-container-low border border-outline-variant text-primary">
            <ClipboardPenLine className="h-4 w-4" />
          </span>
          <div>
            <p className="font-mono text-[12px] font-medium leading-4 text-on-surface-variant">Atividade</p>
            <h2 className="font-display text-[24px] font-semibold leading-8 tracking-[-0.25px] text-on-surface">{activity.title}</h2>
            <p className="mt-1 text-[14px] leading-5 text-on-surface-variant">Se houver conflito de agenda, o sistema exibirá um aviso não bloqueante.</p>
          </div>
        </div>
        <ActivityForm
          action={action}
          submitLabel="Salvar alterações"
          teamMembers={teamMembers}
          defaultValues={{
            title: activity.title,
            description: activity.description ?? "",
            assigneeMemberId: activity.assigneeMemberId,
            startDate: toDateInputValue(activity.startDate),
            endDate: toDateInputValue(activity.endDate),
            status: activity.status,
          }}
        />
      </div>
    </AppShell>
  );
}
