import Link from "next/link";
import { redirect } from "next/navigation";
import { SignOutButton } from "@/components/sign-out-button";
import { getServerAuthSession } from "@/lib/auth";
import { hasRole } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";
import { formatDateBr, formatUnavailabilityType } from "@/lib/unavailabilities";

type Props = { searchParams: { memberId?: string } };

export default async function UnavailabilitiesPage({ searchParams }: Props) {
  const session = await getServerAuthSession();
  if (!session?.user) redirect("/login");

  const canManage = hasRole(session, ["TECH_LEAD"]);
  const memberId = typeof searchParams.memberId === "string" ? searchParams.memberId : undefined;

  const [members, unavailabilities] = await Promise.all([
    prisma.teamMember.findMany({ orderBy: [{ status: "asc" }, { name: "asc" }] }),
    prisma.memberUnavailability.findMany({
      where: memberId ? { teamMemberId: memberId } : undefined,
      include: { teamMember: true },
      orderBy: [{ startDate: "desc" }, { endDate: "desc" }],
    }),
  ]);

  return (
    <>
      <header>
        <div className="inner">
          <div>
            <strong>TechLead OS</strong>
            <div className="muted" style={{ fontSize: 13 }}>Indisponibilidades</div>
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
              <h1 style={{ margin: 0 }}>Folgas e férias</h1>
              <p className="muted" style={{ margin: "4px 0 0" }}>
                Cadastro manual de indisponibilidades por pessoa (sem recorrência).
              </p>
            </div>
            {canManage ? (
              <Link href="/unavailabilities/new"><button>Nova indisponibilidade</button></Link>
            ) : null}
          </div>

          <form className="row" method="get">
            <label style={{ minWidth: 260 }}>
              Filtrar por pessoa
              <select name="memberId" defaultValue={memberId ?? ""}>
                <option value="">Todas</option>
                {members.map((m) => (
                  <option key={m.id} value={m.id}>{m.name}{m.status === "INACTIVE" ? " (Inativo)" : ""}</option>
                ))}
              </select>
            </label>
            <button type="submit" className="secondary">Filtrar</button>
            {memberId ? <Link href="/unavailabilities">Limpar</Link> : null}
          </form>

          {!canManage ? <p className="muted" style={{ margin: 0 }}>Seu perfil é Desenvolvedor: acesso somente leitura.</p> : null}

          {unavailabilities.length === 0 ? (
            <p className="muted">Nenhuma indisponibilidade cadastrada.</p>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr>
                    <th align="left">Pessoa</th>
                    <th align="left">Tipo</th>
                    <th align="left">Início</th>
                    <th align="left">Fim</th>
                    <th align="left">Observação</th>
                    {canManage ? <th align="left">Ações</th> : null}
                  </tr>
                </thead>
                <tbody>
                  {unavailabilities.map((item) => (
                    <tr key={item.id} style={{ borderTop: "1px solid var(--border)" }}>
                      <td style={{ padding: "10px 8px 10px 0" }}>{item.teamMember.name}</td>
                      <td style={{ padding: "10px 8px" }}>{formatUnavailabilityType(item.type)}</td>
                      <td style={{ padding: "10px 8px" }}>{formatDateBr(item.startDate)}</td>
                      <td style={{ padding: "10px 8px" }}>{formatDateBr(item.endDate)}</td>
                      <td style={{ padding: "10px 8px" }}>{item.note || <span className="muted">-</span>}</td>
                      {canManage ? (
                        <td style={{ padding: "10px 0" }}>
                          <Link href={`/unavailabilities/${item.id}/edit`}>Editar</Link>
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
