import Link from "next/link";
import { redirect } from "next/navigation";
import { SignOutButton } from "@/components/sign-out-button";
import { getServerAuthSession } from "@/lib/auth";
import { hasRole } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";
import { formatActivityStatus, formatDateBr } from "@/lib/activities";

export default async function ActivitiesPage() {
  const session = await getServerAuthSession();
  if (!session?.user) redirect("/login");

  const canManage = hasRole(session, ["TECH_LEAD"]);
  const activities = await prisma.activity.findMany({
    include: { assignee: true },
    orderBy: [{ startDate: "desc" }, { createdAt: "desc" }],
  });

  return (
    <>
      <header>
        <div className="inner">
          <div>
            <strong>TechLead OS</strong>
            <div className="muted" style={{ fontSize: 13 }}>Atividades</div>
          </div>
          <div className="row">
            <Link href="/">Dashboard</Link>
            <span className="badge">{session.user.role}</span>
            <SignOutButton />
          </div>
        </div>
      </header>
      <main className="stack">
        <section className="card stack">
          <div className="row" style={{ justifyContent: "space-between" }}>
            <div>
              <h1 style={{ margin: 0 }}>Atividades</h1>
              <p className="muted" style={{ margin: "4px 0 0" }}>
                Cadastro de atividades com responsável único, prazo e observações.
              </p>
            </div>
            {canManage ? (
              <Link href="/activities/new"><button>Nova atividade</button></Link>
            ) : null}
          </div>

          {!canManage ? <p className="muted" style={{ margin: 0 }}>Seu perfil é Desenvolvedor: acesso somente leitura.</p> : null}

          {activities.length === 0 ? (
            <p className="muted">Nenhuma atividade cadastrada.</p>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr>
                    <th align="left">Título</th>
                    <th align="left">Responsável</th>
                    <th align="left">Início</th>
                    <th align="left">Fim</th>
                    <th align="left">Status</th>
                    {canManage ? <th align="left">Ações</th> : null}
                  </tr>
                </thead>
                <tbody>
                  {activities.map((activity) => (
                    <tr key={activity.id} style={{ borderTop: "1px solid var(--border)" }}>
                      <td style={{ padding: "10px 8px 10px 0" }}>
                        <div>{activity.title}</div>
                        {activity.description ? <div className="muted" style={{ fontSize: 12 }}>{activity.description}</div> : null}
                      </td>
                      <td style={{ padding: "10px 8px" }}>{activity.assignee.name}</td>
                      <td style={{ padding: "10px 8px" }}>{formatDateBr(activity.startDate)}</td>
                      <td style={{ padding: "10px 8px" }}>{formatDateBr(activity.endDate)}</td>
                      <td style={{ padding: "10px 8px" }}>{formatActivityStatus(activity.status)}</td>
                      {canManage ? (
                        <td style={{ padding: "10px 0" }}>
                          <Link href={`/activities/${activity.id}/edit`}>Editar</Link>
                        </td>
                      ) : null}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </>
  );
}
