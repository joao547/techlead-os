import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { SignOutButton } from "@/components/sign-out-button";
import { getServerAuthSession } from "@/lib/auth";
import { requireRole } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";
import { TeamMemberForm } from "../../_components/TeamMemberForm";
import { updateTeamMemberAction } from "../../actions";

type Props = { params: { id: string } };

export default async function EditTeamMemberPage({ params }: Props) {
  const session = await getServerAuthSession();
  if (!session?.user) redirect("/login");
  try {
    requireRole(session, ["TECH_LEAD"]);
  } catch {
    redirect("/forbidden");
  }

  const member = await prisma.teamMember.findUnique({ where: { id: params.id } });
  if (!member) notFound();

  const action = updateTeamMemberAction.bind(null, member.id);

  return (
    <>
      <header>
        <div className="inner">
          <div>
            <strong>TechLead OS</strong>
            <div className="muted" style={{ fontSize: 13 }}>Editar pessoa</div>
          </div>
          <div className="row">
            <Link href="/team-members">Voltar</Link>
            <span className="badge">{session.user.role}</span>
            <SignOutButton />
          </div>
        </div>
      </header>
      <main>
        <section className="card stack" style={{ maxWidth: 720 }}>
          <h1 style={{ margin: 0 }}>Editar pessoa</h1>
          <p className="muted" style={{ margin: 0 }}>
            Atualize nome, função ou status.
          </p>
          <TeamMemberForm
            action={action}
            submitLabel="Salvar alterações"
            defaultValues={{ name: member.name, roleTitle: member.roleTitle, status: member.status }}
          />
        </section>
      </main>
    </>
  );
}
