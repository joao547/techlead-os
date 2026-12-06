import Link from "next/link";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { getServerAuthSession } from "@/lib/auth";
import { hasRole } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";
import { TeamAvailabilityView } from "./_components/TeamAvailabilityView";

type Props = {
  searchParams?: Promise<{
    view?: string;
    month?: string;
    day?: string;
  }>;
};

export default async function TeamMembersPage({ searchParams }: Props) {
  const session = await getServerAuthSession();
  if (!session?.user) redirect("/login");

  const canManage = hasRole(session, ["TECH_LEAD"]);
  const sp = (await searchParams) ?? {};

  const [members, unavailabilities] = await Promise.all([
    prisma.teamMember.findMany({ orderBy: [{ status: "asc" }, { name: "asc" }] }),
    prisma.memberUnavailability.findMany({
      include: { teamMember: true },
      orderBy: [{ startDate: "asc" }, { endDate: "asc" }],
    }),
  ]);

  return (
    <AppShell
      title="Time e férias"
      description="Consulte a lista do time e o calendário mensal de férias e folgas."
      role={session.user.role}
      userName={session.user.name}
      userEmail={session.user.email}
      actions={
        canManage ? (
          <div className="flex items-center gap-2">
            <Button asChild variant="outline"><Link href="/unavailabilities/new">Registrar indisponibilidade</Link></Button>
            <Button asChild><Link href="/team-members/new">Cadastrar membro</Link></Button>
          </div>
        ) : undefined
      }
    >
      <TeamAvailabilityView
        members={members.map((m) => ({ id: m.id, name: m.name, roleTitle: m.roleTitle, status: m.status }))}
        unavailabilities={unavailabilities.map((u) => ({
          id: u.id,
          teamMemberId: u.teamMemberId,
          teamMemberName: u.teamMember.name,
          teamMemberRole: u.teamMember.roleTitle,
          type: u.type,
          startDate: u.startDate.toISOString().slice(0, 10),
          endDate: u.endDate.toISOString().slice(0, 10),
          note: u.note,
        }))}
        canManage={canManage}
        initialMonth={typeof sp.month === "string" ? sp.month : undefined}
      />
    </AppShell>
  );
}
