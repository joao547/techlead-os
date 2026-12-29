"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ZodError } from "zod";
import { getServerAuthSession } from "@/lib/auth";
import { AuthError, requireRole } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";
import { parseTeamMemberInput } from "@/lib/team-members";
import { parseTeamContext, withTeamContext } from "@/lib/team-context";

export type TeamMemberActionState = {
  ok: boolean;
  message?: string;
  fieldErrors?: Partial<Record<"name" | "roleTitle" | "status" | "hourBalance" | "teamId", string>>;
};

function toActionError(error: unknown): TeamMemberActionState {
  if (error instanceof ZodError) {
    const fieldErrors: TeamMemberActionState["fieldErrors"] = {};
    for (const issue of error.issues) {
      const field = issue.path[0];
      if (field === "name" || field === "roleTitle" || field === "status" || field === "hourBalance" || field === "teamId") {
        fieldErrors[field] = issue.message;
      }
    }
    return { ok: false, message: "Revise os campos informados.", fieldErrors };
  }
  if (error instanceof AuthError) {
    return { ok: false, message: error.message };
  }
  return { ok: false, message: "Não foi possível salvar a pessoa." };
}

async function requireTechLead() {
  const session = await getServerAuthSession();
  requireRole(session, ["TECH_LEAD"]);
  return session;
}

function getTeamContext(formData: FormData): string | null {
  return parseTeamContext(formData.get("teamContextId") ?? formData.get("teamIdContext"));
}

async function validateTeamId(teamId: string | null | undefined) {
  if (!teamId) return null;
  const team = await prisma.team.findUnique({ where: { id: teamId }, select: { id: true, status: true } });
  if (!team || team.status !== "ACTIVE") {
    return "Time inválido ou inativo.";
  }
  return null;
}

export async function createTeamMemberAction(
  _prevState: TeamMemberActionState,
  formData: FormData,
): Promise<TeamMemberActionState> {
  const teamContext = getTeamContext(formData);
  try {
    await requireTechLead();
    const data = parseTeamMemberInput({
      name: formData.get("name"),
      roleTitle: formData.get("roleTitle"),
      status: formData.get("status") ?? "ACTIVE",
      hourBalance: formData.get("hourBalance"),
      teamId: formData.get("teamId"),
    });

    const teamError = await validateTeamId(data.teamId);
    if (teamError) return { ok: false, fieldErrors: { teamId: teamError }, message: "Revise os campos informados." };

    await prisma.teamMember.create({
      data: {
        name: data.name,
        roleTitle: data.roleTitle,
        status: data.status,
        hourBalance: data.hourBalance,
        teamId: data.teamId ?? null,
      },
    });
  } catch (error) {
    return toActionError(error);
  }

  revalidatePath("/team-members");
  revalidatePath("/activities");
  revalidatePath("/admin/teams");
  redirect(withTeamContext("/team-members", teamContext));
}

export async function updateTeamMemberAction(
  memberId: string,
  _prevState: TeamMemberActionState,
  formData: FormData,
): Promise<TeamMemberActionState> {
  const teamContext = getTeamContext(formData);
  try {
    await requireTechLead();
    const data = parseTeamMemberInput({
      name: formData.get("name"),
      roleTitle: formData.get("roleTitle"),
      status: formData.get("status") ?? "ACTIVE",
      hourBalance: formData.get("hourBalance"),
      teamId: formData.get("teamId"),
    });

    const current = await prisma.teamMember.findUnique({ where: { id: memberId }, select: { teamId: true } });
    const nextTeamId = data.teamId ?? null;
    // Permite salvar outros campos mantendo o vínculo atual, mesmo que o time esteja inativo.
    if (!current || nextTeamId !== (current.teamId ?? null)) {
      const teamError = await validateTeamId(data.teamId);
      if (teamError) return { ok: false, fieldErrors: { teamId: teamError }, message: "Revise os campos informados." };
    }

    await prisma.teamMember.update({
      where: { id: memberId },
      data: {
        name: data.name,
        roleTitle: data.roleTitle,
        status: data.status,
        hourBalance: data.hourBalance,
        teamId: data.teamId ?? null,
      },
    });
  } catch (error) {
    return toActionError(error);
  }

  revalidatePath("/team-members");
  revalidatePath("/activities");
  revalidatePath("/admin/teams");
  redirect(withTeamContext("/team-members", teamContext));
}
