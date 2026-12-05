import Link from "next/link";
import { redirect } from "next/navigation";
import { SignOutButton } from "@/components/sign-out-button";
import { getServerAuthSession } from "@/lib/auth";
import { requireRole } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";
import { createActivityAction } from "../actions";
import { ActivityForm } from "../_components/ActivityForm";

export default async function NewActivityPage() {
  const session = await getServerAuthSession();
  if (!session?.user) redirect("/login");
  try {
    requireRole(session, ["TECH_LEAD"]);
  } catch {
    redirect("/forbidden");
  }

  const teamMembers = await prisma.teamMember.findMany({ orderBy: [{ status: "asc" }, { name: "asc" }] });

  return (
    <>
      <header>
        <div className="inner">
          <div>
            <strong>TechLead OS</strong>
            <div className="muted" style={{ fontSize: 13 }}>Nova atividade</div>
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
          <h1 style={{ margin: 0 }}>Cadastrar atividade</h1>
          <p className="muted" style={{ margin: 0 }}>Defina título, responsável, prazo e observações.</p>
          <ActivityForm action={createActivityAction} submitLabel="Criar atividade" teamMembers={teamMembers} />
        </section>
      </main>
    </>
  );
}
