"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ZodError } from "zod";
import { getServerAuthSession } from "@/lib/auth";
import { AuthError, requireRole } from "@/lib/auth-guards";
import { computeHourBalanceAdjustments } from "@/lib/hour-bank";
import { prisma } from "@/lib/prisma";
import { parseUnavailabilityInput, toDateOnlyUtc } from "@/lib/unavailabilities";
import { parseTeamContext, withTeamContext } from "@/lib/team-context";

export type UnavailabilityActionState = {
  ok: boolean;
  message?: string;
  fieldErrors?: Partial<Record<"teamMemberId" | "type" | "startDate" | "endDate" | "note" | "hoursDeducted", string>>;
};

function toActionError(error: unknown): UnavailabilityActionState {
  if (error instanceof ZodError) {
    const fieldErrors: UnavailabilityActionState["fieldErrors"] = {};
    for (const issue of error.issues) {
      const field = issue.path[0];
      if (
        field === "teamMemberId" ||
        field === "type" ||
        field === "startDate" ||
        field === "endDate" ||
        field === "note" ||
        field === "hoursDeducted"
      ) {
        fieldErrors[field] = issue.message;
      }
    }
    return { ok: false, message: "Revise os campos informados.", fieldErrors };
  }
  if (error instanceof AuthError) {
    return { ok: false, message: error.message };
  }
  return { ok: false, message: "Não foi possível salvar a indisponibilidade." };
}

async function requireTechLead() {
  const session = await getServerAuthSession();
  requireRole(session, ["TECH_LEAD"]);
  return session;
}

export async function createUnavailabilityAction(
  _prevState: UnavailabilityActionState,
  formData: FormData,
): Promise<UnavailabilityActionState> {
  try {
    const session = await requireTechLead();
    const data = parseUnavailabilityInput({
      teamMemberId: formData.get("teamMemberId"),
      type: formData.get("type"),
      startDate: formData.get("startDate"),
      endDate: formData.get("endDate"),
      note: formData.get("note"),
      hoursDeducted: formData.get("hoursDeducted"),
    });

    await prisma.$transaction(async (tx) => {
      await tx.memberUnavailability.create({
        data: {
          teamMemberId: data.teamMemberId,
          type: data.type,
          startDate: toDateOnlyUtc(data.startDate),
          endDate: toDateOnlyUtc(data.endDate),
          note: data.note || null,
          hoursDeducted: data.hoursDeducted,
          createdByUserId: session?.user.id ?? null,
        },
      });

      if (data.hoursDeducted) {
        await tx.teamMember.update({
          where: { id: data.teamMemberId },
          data: { hourBalance: { decrement: data.hoursDeducted } },
        });
      }
    });
  } catch (error) {
    return toActionError(error);
  }

  const teamContext = parseTeamContext(formData.get("teamId"));
  revalidatePath("/unavailabilities");
  revalidatePath("/team-members");
  redirect(withTeamContext("/unavailabilities", teamContext));
}

export async function updateUnavailabilityAction(
  unavailabilityId: string,
  _prevState: UnavailabilityActionState,
  formData: FormData,
): Promise<UnavailabilityActionState> {
  try {
    await requireTechLead();
    const data = parseUnavailabilityInput({
      teamMemberId: formData.get("teamMemberId"),
      type: formData.get("type"),
      startDate: formData.get("startDate"),
      endDate: formData.get("endDate"),
      note: formData.get("note"),
      hoursDeducted: formData.get("hoursDeducted"),
    });

    await prisma.$transaction(async (tx) => {
      const current = await tx.memberUnavailability.findUnique({
        where: { id: unavailabilityId },
        select: { id: true, teamMemberId: true, hoursDeducted: true },
      });

      if (!current) {
        throw new Error("UNAVAILABILITY_NOT_FOUND");
      }

      const adjustments = computeHourBalanceAdjustments({
        oldMemberId: current.teamMemberId,
        oldHoursDeducted: current.hoursDeducted == null ? null : Number(current.hoursDeducted),
        newMemberId: data.teamMemberId,
        newHoursDeducted: data.hoursDeducted,
      });

      await tx.memberUnavailability.update({
        where: { id: unavailabilityId },
        data: {
          teamMemberId: data.teamMemberId,
          type: data.type,
          startDate: toDateOnlyUtc(data.startDate),
          endDate: toDateOnlyUtc(data.endDate),
          note: data.note || null,
          hoursDeducted: data.hoursDeducted,
        },
      });

      for (const adjustment of adjustments) {
        if (adjustment.amountHours === 0) continue;
        await tx.teamMember.update({
          where: { id: adjustment.teamMemberId },
          data: { hourBalance: { increment: adjustment.amountHours } },
        });
      }
    });
  } catch (error) {
    if (error instanceof Error && error.message === "UNAVAILABILITY_NOT_FOUND") {
      return { ok: false, message: "Indisponibilidade não encontrada." };
    }
    return toActionError(error);
  }

  const teamContext = parseTeamContext(formData.get("teamId"));
  revalidatePath("/unavailabilities");
  revalidatePath("/team-members");
  redirect(withTeamContext("/unavailabilities", teamContext));
}
