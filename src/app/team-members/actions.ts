"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ZodError } from "zod";
import { getServerAuthSession } from "@/lib/auth";
import { AuthError, requireRole } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";
import { parseTeamMemberInput } from "@/lib/team-members";

export type TeamMemberActionState = {
  ok: boolean;
  message?: string;
  fieldErrors?: Partial<Record<"name" | "roleTitle" | "status" | "hourBalance", string>>;
};

function toActionError(error: unknown): TeamMemberActionState {
  if (error instanceof ZodError) {
    const fieldErrors: TeamMemberActionState["fieldErrors"] = {};
    for (const issue of error.issues) {
      const field = issue.path[0];
      if (field === "name" || field === "roleTitle" || field === "status" || field === "hourBalance") {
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

export async function createTeamMemberAction(
  _prevState: TeamMemberActionState,
  formData: FormData,
): Promise<TeamMemberActionState> {
  try {
    await requireTechLead();
    const data = parseTeamMemberInput({
      name: formData.get("name"),
      roleTitle: formData.get("roleTitle"),
      status: formData.get("status") ?? "ACTIVE",
      hourBalance: formData.get("hourBalance"),
    });

    await prisma.teamMember.create({ data });
  } catch (error) {
    return toActionError(error);
  }

  revalidatePath("/team-members");
  redirect("/team-members");
}

export async function updateTeamMemberAction(
  teamMemberId: string,
  _prevState: TeamMemberActionState,
  formData: FormData,
): Promise<TeamMemberActionState> {
  try {
    await requireTechLead();
    const data = parseTeamMemberInput({
      name: formData.get("name"),
      roleTitle: formData.get("roleTitle"),
      status: formData.get("status") ?? "ACTIVE",
      hourBalance: formData.get("hourBalance"),
    });

    await prisma.teamMember.update({
      where: { id: teamMemberId },
      data,
    });
  } catch (error) {
    return toActionError(error);
  }

  revalidatePath("/team-members");
  redirect("/team-members");
}

export async function toggleTeamMemberStatusAction(formData: FormData): Promise<void> {
  await requireTechLead();
  const id = String(formData.get("id") ?? "");
  const currentStatus = String(formData.get("currentStatus") ?? "");

  if (!id || (currentStatus !== "ACTIVE" && currentStatus !== "INACTIVE")) {
    return;
  }

  await prisma.teamMember.update({
    where: { id },
    data: { status: currentStatus === "ACTIVE" ? "INACTIVE" : "ACTIVE" },
  });

  revalidatePath("/team-members");
}
