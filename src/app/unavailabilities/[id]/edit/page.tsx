import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { SignOutButton } from "@/components/sign-out-button";
import { getServerAuthSession } from "@/lib/auth";
import { requireRole } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";
import { UnavailabilityForm } from "../../_components/UnavailabilityForm";
import { updateUnavailabilityAction } from "../../actions";

type Props = { params: { id: string } };

function toDateInputValue(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export default async function EditUnavailabilityPage({ params }: Props) {
  const session = await getServerAuthSession();
  if (!session?.user) redirect("/login");
  try {
    requireRole(session, ["TECH_LEAD"]);
  } catch {
    redirect("/forbidden");
  }

  const [item, teamMembers] = await Promise.all([
    prisma.memberUnavailability.findUnique({ where: { id: params.id } }),
    prisma.teamMember.findMany({ orderBy: [{ status: "asc" }, { name: "asc" }] }),
  ]);
  if (!item) notFound();

  const action = updateUnavailabilityAction.bind(null, item.id);

  return (
    <>
      <header>
        <div className="inner">
          <div>
            <strong>TechLead OS</strong>
            <div className="muted" style={{ fontSize: 13 }}>Editar indisponibilidade</div>
          </div>
          <div className="row">
            <Link href="/unavailabilities">Voltar</Link>
            <span className="badge">{session.user.role}</span>
            <SignOutButton />
          </div>
        </div>
      </header>
      <main>
        <section className="card stack" style={{ maxWidth: 760 }}>
          <h1 style={{ margin: 0 }}>Editar folga/férias</h1>
          <p className="muted" style={{ margin: 0 }}>Ajuste pessoa, tipo, período ou observação.</p>
          <UnavailabilityForm
            action={action}
            submitLabel="Salvar alterações"
            teamMembers={teamMembers}
            defaultValues={{
              teamMemberId: item.teamMemberId,
              type: item.type,
              startDate: toDateInputValue(item.startDate),
              endDate: toDateInputValue(item.endDate),
              note: item.note ?? "",
            }}
          />
        </section>
      </main>
    </>
  );
}
