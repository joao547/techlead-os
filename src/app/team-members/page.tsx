import Link from "next/link";
import { redirect } from "next/navigation";
import { SignOutButton } from "@/components/sign-out-button";
import { getServerAuthSession } from "@/lib/auth";
import { hasRole } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";
import { formatTeamMemberStatus } from "@/lib/team-members";
import { toggleTeamMemberStatusAction } from "./actions";

export default async function TeamMembersPage() {
  const session = await getServerAuthSession();
  if (!session?.user) redirect("/login");

  const canManage = hasRole(session, ["TECH_LEAD"]);
  const members = await prisma.teamMember.findMany({
    orderBy: [{ status: "asc" }, { name: "asc" }],
  });

  return (
    <>
      <header>
        <div className="inner">
          <div>
            <strong>TechLead OS</strong>
            <div className="muted" style={{ fontSize: 13 }}>
              Pessoas do time
            </div>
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
              <h1 style={{ margin: 0 }}>Pessoas</h1>
              <p className="muted" style={{ margin: "4px 0 0" }}>
                Cadastro de membros do time e função (MVP).
              </p>
            </div>
            {canManage ? (
              <Link href="/team-members/new">
                <button>Nova pessoa</button>
              </Link>
            ) : null}
          </div>

          {!canManage ? (
            <p className="muted" style={{ margin: 0 }}>
              Seu perfil é Desenvolvedor: acesso somente leitura.
            </p>
          ) : null}

          {members.length === 0 ? (
            <p className="muted">Nenhuma pessoa cadastrada ainda.</p>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr>
                    <th align="left">Nome</th>
                    <th align="left">Função</th>
                    <th align="left">Status</th>
                    {canManage ? <th align="left">Ações</th> : null}
                  </tr>
                </thead>
                <tbody>
                  {members.map((member) => (
                    <tr key={member.id} style={{ borderTop: "1px solid var(--border)" }}>
                      <td style={{ padding: "10px 8px 10px 0" }}>{member.name}</td>
                      <td style={{ padding: "10px 8px" }}>{member.roleTitle}</td>
                      <td style={{ padding: "10px 8px" }}>{formatTeamMemberStatus(member.status)}</td>
                      {canManage ? (
                        <td style={{ padding: "10px 0" }}>
                          <div className="row">
                            <Link href={`/team-members/${member.id}/edit`}>Editar</Link>
                            <form action={toggleTeamMemberStatusAction}>
                              <input type="hidden" name="id" value={member.id} />
                              <input type="hidden" name="currentStatus" value={member.status} />
                              <button type="submit" className="secondary">
                                {member.status === "ACTIVE" ? "Inativar" : "Ativar"}
                              </button>
                            </form>
                          </div>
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
