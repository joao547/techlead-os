import { z } from "zod";

export const TEAM_CONTEXT_ALL = "all";

const teamIdSchema = z.string().uuid();

export function parseTeamContext(teamId: unknown): string | null {
  if (typeof teamId !== "string") return null;
  const v = teamId.trim();
  if (!v || v === TEAM_CONTEXT_ALL) return null;
  return teamIdSchema.safeParse(v).success ? v : null;
}

export function withTeamContext(href: string, teamId?: string | null): string {
  if (!teamId) return href;
  const [pathAndQuery, hash] = href.split("#", 2);
  const [path, query = ""] = pathAndQuery.split("?", 2);
  const params = new URLSearchParams(query);
  params.set("teamId", teamId);
  const qs = params.toString();
  return `${path}${qs ? `?${qs}` : ""}${hash ? `#${hash}` : ""}`;
}

export function buildTeamContextHref(pathname: string, _currentSearch: string, nextTeamId: string | null): string {
  const params = new URLSearchParams();
  if (nextTeamId) params.set("teamId", nextTeamId);

  // Ao trocar de time, reseta filtros/parâmetros para evitar estado inválido no novo contexto.
  const qs = params.toString();
  return `${pathname}${qs ? `?${qs}` : ""}`;
}
