import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { SignOutButton } from "@/components/sign-out-button";
import { getServerAuthSession } from "@/lib/auth";
import { requireRole } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";
import { updateActivityAction } from "../../actions";
import { ActivityForm } from "../../_components/ActivityForm";

type Props = { params: { id: string } };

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

  const [activity, teamMembers] = await Promise.all([
    prisma.activity.findUnique({ where: { id: params.id } }),
    prisma.teamMember.findMany({ orderBy: [{ status: "asc" }, { name: "asc" }] }),
  ]);
  if (!activity) notFound();

  const action = updateActivityAction.bind(null, activity.id);

  return (
    <>
      <header>
        <div className="inner">
          <div>
            <strong>TechLead OS</strong>
            <div className="muted" style={{ fontSize: 13 }}>Editar atividade</div>
          </div>
          <div className="row">
            <Link href="/activities">Voltar</Link>
            <span className="badge">{session.user.role}</span>
            <SignOutButton />
          </div>
        </div>
      </header>
      <main>
        <section className="card stack" style={{ maxWidth: 760 }}>
          <h1 style={{ margin: 0 }}>Editar atividade</h1>
          <p className="muted" style={{ margin: 0 }}>Atualize responsável, prazo, status e observações.</p>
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
        </section>
      </main>
    </>
  );
}
