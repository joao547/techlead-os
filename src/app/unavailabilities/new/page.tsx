import Link from "next/link";
import { redirect } from "next/navigation";
import { SignOutButton } from "@/components/sign-out-button";
import { getServerAuthSession } from "@/lib/auth";
import { requireRole } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";
import { UnavailabilityForm } from "../_components/UnavailabilityForm";
import { createUnavailabilityAction } from "../actions";

export default async function NewUnavailabilityPage() {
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
            <div className="muted" style={{ fontSize: 13 }}>Nova indisponibilidade</div>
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
          <h1 style={{ margin: 0 }}>Cadastrar folga/férias</h1>
          <p className="muted" style={{ margin: 0 }}>Informe a pessoa, tipo e período da indisponibilidade.</p>
          <UnavailabilityForm action={createUnavailabilityAction} submitLabel="Criar indisponibilidade" teamMembers={teamMembers} />
        </section>
      </main>
    </>
  );
}
