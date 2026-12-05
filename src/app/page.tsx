import Link from "next/link";
import { redirect } from "next/navigation";
import { SignOutButton } from "@/components/sign-out-button";
import { getServerAuthSession } from "@/lib/auth";
import { hasRole } from "@/lib/auth-guards";

export default async function DashboardPage() {
  const session = await getServerAuthSession();
  if (!session?.user) {
    redirect("/login");
  }

  const isTechLead = hasRole(session, ["TECH_LEAD"]);

  return (
    <>
      <header>
        <div className="inner">
          <div>
            <strong>TechLead OS</strong>
            <div className="muted" style={{ fontSize: 13 }}>
              MVP em construção
            </div>
          </div>
          <div className="row">
            <span className="badge">{session.user.role}</span>
            <SignOutButton />
          </div>
        </div>
      </header>
      <main className="stack">
        <section className="card stack">
          <h1 style={{ margin: 0 }}>Dashboard</h1>
          <p style={{ margin: 0 }}>
            Olá, <strong>{session.user.name || session.user.email}</strong>.
          </p>
          <p className="muted" style={{ margin: 0 }}>
            Base autenticada pronta. Próximos módulos do MVP serão adicionados por tarefa.
          </p>
        </section>

        <section className="card stack">
          <h2 style={{ margin: 0, fontSize: 18 }}>Módulos</h2>
          <ul>
            <li>
              <Link href="/team-members">Pessoas do time</Link> (cadastro e status)
            </li>
            <li>
              <Link href="/unavailabilities">Indisponibilidades</Link> (folgas e férias por pessoa)
            </li>
            <li>
              <Link href="/activities">Atividades</Link> (cadastro, responsável e prazo)
            </li>
          </ul>
        </section>

        <section className="card stack">
          <h2 style={{ margin: 0, fontSize: 18 }}>Acesso por perfil</h2>
          <ul>
            <li>
              <strong>Tech Lead:</strong> gestão (pessoas, indisponibilidades, atividades e configuração)
            </li>
            <li>
              <strong>Desenvolvedor:</strong> consulta/acompanhamento (menor privilégio)
            </li>
          </ul>
          {isTechLead ? (
            <p style={{ margin: 0 }}>
              Área administrativa de exemplo: <Link href="/admin/settings">/admin/settings</Link>.
            </p>
          ) : (
            <p className="muted" style={{ margin: 0 }}>
              Você está autenticado como Desenvolvedor (somente leitura no MVP). A área administrativa é restrita ao Tech Lead.
            </p>
          )}
        </section>
      </main>
    </>
  );
}
