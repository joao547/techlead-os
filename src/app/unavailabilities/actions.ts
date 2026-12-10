"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ZodError } from "zod";
import { getServerAuthSession } from "@/lib/auth";
import { AuthError, requireRole } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";
import { parseUnavailabilityInput, toDateOnlyUtc } from "@/lib/unavailabilities";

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

  revalidatePath("/unavailabilities");
  revalidatePath("/team-members");
  redirect("/unavailabilities");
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

    await prisma.memberUnavailability.update({
      where: { id: unavailabilityId },
      data: {
        teamMemberId: data.teamMemberId,
        type: data.type,
        startDate: toDateOnlyUtc(data.startDate),
        endDate: toDateOnlyUtc(data.endDate),
        note: data.note || null,
        // hoursDeducted não é alterado na edição para evitar inconsistência de saldo (modelo mínimo).
      },
    });
  } catch (error) {
    return toActionError(error);
  }

  revalidatePath("/unavailabilities");
  revalidatePath("/team-members");
  redirect("/unavailabilities");
}
