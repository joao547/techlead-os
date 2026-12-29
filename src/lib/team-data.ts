import { prisma } from "@/lib/prisma";
import { parseTeamContext } from "@/lib/team-context";

export type TeamOption = { id: string; name: string };

export async function getTeamOptions(): Promise<TeamOption[]> {
  return prisma.team.findMany({
    where: { status: "ACTIVE" },
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });
}

export async function resolveTeamContext(searchParams?: Record<string, unknown>): Promise<{
  teamId: string | null;
  teams: TeamOption[];
}> {
  const raw = typeof searchParams?.teamId === "string" ? searchParams.teamId : null;
  const requested = parseTeamContext(raw);
  const teams = await getTeamOptions();
  const teamId = requested && teams.some((t) => t.id === requested) ? requested : null;
  return { teamId, teams };
}
