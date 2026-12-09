"use server";

import { revalidatePath } from "next/cache";
import { ZodError } from "zod";
import { getServerAuthSession } from "@/lib/auth";
import { AuthError, requireRole } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";
import { parseCreateImpedimentInput, parseResolveImpedimentInput } from "@/lib/impediments";

export type ImpedimentActionState = {
  ok: boolean;
  message?: string;
  fieldErrors?: Partial<Record<"reason" | "resolution", string>>;
};

function toActionError(error: unknown): ImpedimentActionState {
  if (error instanceof ZodError) {
    const fieldErrors: ImpedimentActionState["fieldErrors"] = {};
    for (const issue of error.issues) {
      const field = issue.path[0];
      if (field === "reason" || field === "resolution") fieldErrors[field] = issue.message;
    }
    return { ok: false, message: "Revise os campos informados.", fieldErrors };
  }
  if (error instanceof AuthError) {
    return { ok: false, message: error.message };
  }
  const maybePrisma = error as { code?: string };
  if (maybePrisma?.code === "P2025") {
    return { ok: false, message: "Impedimento ou atividade não encontrado." };
  }
  return { ok: false, message: "Não foi possível salvar o impedimento." };
}

async function requireTechLead() {
  const session = await getServerAuthSession();
  requireRole(session, ["TECH_LEAD"]);
  return session;
}

export async function createImpedimentAction(
  activityId: string,
  _prevState: ImpedimentActionState,
  formData: FormData,
): Promise<ImpedimentActionState> {
  try {
    const session = await requireTechLead();
    const data = parseCreateImpedimentInput({ reason: formData.get("reason") });

    const activity = await prisma.activity.findUnique({ where: { id: activityId }, select: { id: true } });
    if (!activity) return { ok: false, message: "Atividade não encontrada." };

    await prisma.activityImpediment.create({
      data: {
        activityId,
        reason: data.reason,
        createdByUserId: session?.user.id ?? null,
      },
    });

    revalidatePath(`/activities/${activityId}`);
    revalidatePath("/activities");
    revalidatePath("/");
    return { ok: true, message: "Impedimento registrado." };
  } catch (error) {
    return toActionError(error);
  }
}

export async function resolveImpedimentAction(
  activityId: string,
  impedimentId: string,
  _prevState: ImpedimentActionState,
  formData: FormData,
): Promise<ImpedimentActionState> {
  try {
    const session = await requireTechLead();
    const data = parseResolveImpedimentInput({ resolution: formData.get("resolution") });

    const existing = await prisma.activityImpediment.findUnique({
      where: { id: impedimentId },
      select: { id: true, activityId: true, isResolved: true },
    });
    if (!existing || existing.activityId !== activityId) {
      return { ok: false, message: "Impedimento não encontrado." };
    }
    if (existing.isResolved) {
      return { ok: false, message: "Este impedimento já foi resolvido." };
    }

    await prisma.activityImpediment.update({
      where: { id: impedimentId },
      data: {
        isResolved: true,
        resolution: data.resolution,
        resolvedAt: new Date(),
        resolvedByUserId: session?.user.id ?? null,
      },
    });

    revalidatePath(`/activities/${activityId}`);
    revalidatePath("/activities");
    revalidatePath("/");
    return { ok: true, message: "Impedimento resolvido." };
  } catch (error) {
    return toActionError(error);
  }
}
