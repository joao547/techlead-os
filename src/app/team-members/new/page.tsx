import Link from "next/link";
import { redirect } from "next/navigation";
import { SignOutButton } from "@/components/sign-out-button";
import { getServerAuthSession } from "@/lib/auth";
import { requireRole } from "@/lib/auth-guards";
import { TeamMemberForm } from "../_components/TeamMemberForm";
import { createTeamMemberAction } from "../actions";

export default async function NewTeamMemberPage() {
  const session = await getServerAuthSession();
  if (!session?.user) redirect("/login");
  try {
    requireRole(session, ["TECH_LEAD"]);
  } catch {
    redirect("/forbidden");
  }

  return (
    <>
      <header>
        <div className="inner">
          <div>
            <strong>TechLead OS</strong>
            <div className="muted" style={{ fontSize: 13 }}>Nova pessoa</div>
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
          <h1 style={{ margin: 0 }}>Cadastrar pessoa</h1>
          <p className="muted" style={{ margin: 0 }}>
            Preencha os dados básicos do membro do time.
          </p>
          <TeamMemberForm action={createTeamMemberAction} submitLabel="Criar pessoa" />
        </section>
      </main>
    </>
  );
}
