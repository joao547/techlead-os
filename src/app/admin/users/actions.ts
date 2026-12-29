"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { hash } from "bcryptjs";
import { ZodError } from "zod";
import { getServerAuthSession } from "@/lib/auth";
import { AuthError, requireRole } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";
import { parseCreateUserInput, parseUpdateUserInput } from "@/lib/users";
import { parseTeamContext, withTeamContext } from "@/lib/team-context";

export type UserActionState = {
  ok: boolean;
  message?: string;
  fieldErrors?: Partial<Record<"name" | "email" | "role" | "password" | "isActive", string>>;
};

function toActionError(error: unknown): UserActionState {
  if (error instanceof ZodError) {
    const fieldErrors: UserActionState["fieldErrors"] = {};
    for (const issue of error.issues) {
      const field = issue.path[0];
      if (field === "name" || field === "email" || field === "role" || field === "password" || field === "isActive") {
        fieldErrors[field] = issue.message;
      }
    }
    return { ok: false, message: "Revise os campos informados.", fieldErrors };
  }
  if (error instanceof AuthError) {
    return { ok: false, message: error.message };
  }
  const maybePrisma = error as { code?: string };
  if (maybePrisma?.code === "P2002") {
    return { ok: false, message: "Já existe um usuário com este e-mail.", fieldErrors: { email: "E-mail já cadastrado." } };
  }
  return { ok: false, message: "Não foi possível salvar o usuário." };
}

async function requireTechLead() {
  const session = await getServerAuthSession();
  requireRole(session, ["TECH_LEAD"]);
  return session;
}

async function ensureNotRemovingLastActiveTechLead(targetUserId: string, nextRole: "TECH_LEAD" | "DEVELOPER", nextIsActive: boolean) {
  const target = await prisma.user.findUnique({ where: { id: targetUserId }, select: { id: true, role: true, isActive: true } });
  if (!target) throw new Error("Usuário não encontrado.");

  const wasActiveTechLead = target.role === "TECH_LEAD" && target.isActive;
  const willBeActiveTechLead = nextRole === "TECH_LEAD" && nextIsActive;
  if (!wasActiveTechLead || willBeActiveTechLead) return;

  const otherActiveTechLeads = await prisma.user.count({
    where: { id: { not: targetUserId }, role: "TECH_LEAD", isActive: true },
  });
  if (otherActiveTechLeads === 0) {
    throw new AuthError("Não é possível remover o último Tech Lead ativo do sistema.", 403);
  }
}

export async function createUserAction(
  _prevState: UserActionState,
  formData: FormData,
): Promise<UserActionState> {
  try {
    await requireTechLead();
    const data = parseCreateUserInput({
      name: formData.get("name"),
      email: formData.get("email"),
      role: formData.get("role"),
      password: formData.get("password"),
      isActive: formData.get("isActive"),
    });

    const passwordHash = await hash(data.password, 10);
    await prisma.user.create({
      data: {
        name: data.name,
        email: data.email,
        role: data.role,
        passwordHash,
        isActive: data.isActive,
      },
    });
  } catch (error) {
    return toActionError(error);
  }

  const teamContext = parseTeamContext(formData.get("teamId"));
  revalidatePath("/admin/users");
  redirect(withTeamContext("/admin/users", teamContext));
}

export async function updateUserAction(
  userId: string,
  _prevState: UserActionState,
  formData: FormData,
): Promise<UserActionState> {
  try {
    const session = await requireTechLead();
    const data = parseUpdateUserInput({
      name: formData.get("name"),
      email: formData.get("email"),
      role: formData.get("role"),
      isActive: formData.get("isActive"),
      password: formData.get("password"),
    });

    if (session?.user.id === userId && (!data.isActive || data.role !== "TECH_LEAD")) {
      return { ok: false, message: "Você não pode remover seu próprio acesso de Tech Lead." };
    }

    // Safety: avoid removing the last active Tech Lead.
    await ensureNotRemovingLastActiveTechLead(userId, data.role, data.isActive);

    const passwordHash = data.password ? await hash(data.password, 10) : undefined;

    await prisma.user.update({
      where: { id: userId },
      data: {
        name: data.name,
        email: data.email,
        role: data.role,
        isActive: data.isActive,
        ...(passwordHash ? { passwordHash } : {}),
      },
    });

    // If admin edited own account, session keeps role until next login; acceptable for MVP.
    void session;
  } catch (error) {
    return toActionError(error);
  }

  const teamContext = parseTeamContext(formData.get("teamId"));
  revalidatePath("/admin/users");
  redirect(withTeamContext("/admin/users", teamContext));
}
