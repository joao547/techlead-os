"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ZodError } from "zod";
import { getServerAuthSession } from "@/lib/auth";
import { AuthError, requireRole } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";
import { parseTeamInput } from "@/lib/teams";
import { parseTeamContext, withTeamContext } from "@/lib/team-context";

export type TeamActionState = {
  ok: boolean;
  message?: string;
  fieldErrors?: Partial<Record<"name" | "status", string>>;
};

function isUniqueNameError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const e = error as { code?: string };
  return e.code === "P2002";
}

function toActionError(error: unknown): TeamActionState {
  if (error instanceof ZodError) {
    const fieldErrors: TeamActionState["fieldErrors"] = {};
    for (const issue of error.issues) {
      const field = issue.path[0];
      if (field === "name" || field === "status") fieldErrors[field] = issue.message;
    }
    return { ok: false, message: "Revise os campos informados.", fieldErrors };
  }
  if (error instanceof AuthError) return { ok: false, message: error.message };
  if (isUniqueNameError(error)) {
    return { ok: false, message: "Revise os campos informados.", fieldErrors: { name: "Já existe um time com esse nome." } };
  }
  return { ok: false, message: "Não foi possível salvar o time." };
}

async function requireTechLead() {
  const session = await getServerAuthSession();
  requireRole(session, ["TECH_LEAD"]);
  return session;
}

async function ensureUniqueTeamName(name: string, ignoreTeamId?: string) {
  const existing = await prisma.team.findMany({ select: { id: true, name: true } });
  const normalized = name.trim().toLocaleLowerCase();
  const conflict = existing.find((t) => t.id !== ignoreTeamId && t.name.trim().toLocaleLowerCase() === normalized);
  if (conflict) throw Object.assign(new Error("TEAM_NAME_DUPLICATE"), { code: "TEAM_NAME_DUPLICATE" });
}

function parseTeamContextFromFormData(formData: FormData): string | null {
  return parseTeamContext(formData.get("teamId"));
}

export async function createTeamAction(_prevState: TeamActionState, formData: FormData): Promise<TeamActionState> {
  const selectedTeamId = parseTeamContextFromFormData(formData);
  try {
    const session = await requireTechLead();
    const data = parseTeamInput({ name: formData.get("name"), status: formData.get("status") ?? "ACTIVE" });
    await ensureUniqueTeamName(data.name);
    await prisma.team.create({ data: { ...data, createdByUserId: session?.user.id ?? null } });
  } catch (error) {
    if (error && typeof error === "object" && (error as { code?: string }).code === "TEAM_NAME_DUPLICATE") {
      return { ok: false, message: "Revise os campos informados.", fieldErrors: { name: "Já existe um time com esse nome." } };
    }
    return toActionError(error);
  }
  revalidatePath("/admin/teams");
  revalidatePath("/team-members");
  redirect(withTeamContext("/admin/teams", selectedTeamId));
}

export async function updateTeamAction(teamId: string, _prevState: TeamActionState, formData: FormData): Promise<TeamActionState> {
  const selectedTeamId = parseTeamContextFromFormData(formData);
  try {
    await requireTechLead();
    const data = parseTeamInput({ name: formData.get("name"), status: formData.get("status") ?? "ACTIVE" });
    await ensureUniqueTeamName(data.name, teamId);
    await prisma.team.update({ where: { id: teamId }, data });
  } catch (error) {
    if (error && typeof error === "object" && (error as { code?: string }).code === "TEAM_NAME_DUPLICATE") {
      return { ok: false, message: "Revise os campos informados.", fieldErrors: { name: "Já existe um time com esse nome." } };
    }
    return toActionError(error);
  }
  revalidatePath("/admin/teams");
  revalidatePath("/team-members");
  redirect(withTeamContext("/admin/teams", selectedTeamId));
}
