"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ZodError } from "zod";
import { getServerAuthSession } from "@/lib/auth";
import { AuthError, requireRole } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";
import { parseActivityInput, toDateOnlyUtc } from "@/lib/activities";

export type ActivityActionState = {
  ok: boolean;
  message?: string;
  fieldErrors?: Partial<
    Record<"title" | "description" | "assigneeMemberId" | "startDate" | "endDate" | "status", string>
  >;
};

function toActionError(error: unknown): ActivityActionState {
  if (error instanceof ZodError) {
    const fieldErrors: ActivityActionState["fieldErrors"] = {};
    for (const issue of error.issues) {
      const field = issue.path[0];
      if (
        field === "title" ||
        field === "description" ||
        field === "assigneeMemberId" ||
        field === "startDate" ||
        field === "endDate" ||
        field === "status"
      ) {
        fieldErrors[field] = issue.message;
      }
    }
    return { ok: false, message: "Revise os campos informados.", fieldErrors };
  }
  if (error instanceof AuthError) {
    return { ok: false, message: error.message };
  }
  return { ok: false, message: "Não foi possível salvar a atividade." };
}

async function requireTechLead() {
  const session = await getServerAuthSession();
  requireRole(session, ["TECH_LEAD"]);
  return session;
}

export async function createActivityAction(
  _prevState: ActivityActionState,
  formData: FormData,
): Promise<ActivityActionState> {
  try {
    const session = await requireTechLead();
    const data = parseActivityInput({
      title: formData.get("title"),
      description: formData.get("description"),
      assigneeMemberId: formData.get("assigneeMemberId"),
      startDate: formData.get("startDate"),
      endDate: formData.get("endDate"),
      status: formData.get("status") ?? "PLANNED",
    });

    await prisma.activity.create({
      data: {
        title: data.title,
        description: data.description || null,
        assigneeMemberId: data.assigneeMemberId,
        startDate: toDateOnlyUtc(data.startDate),
        endDate: toDateOnlyUtc(data.endDate),
        status: data.status,
        createdByUserId: session?.user.id ?? null,
      },
    });
  } catch (error) {
    return toActionError(error);
  }

  revalidatePath("/activities");
  redirect("/activities");
}

export async function updateActivityAction(
  activityId: string,
  _prevState: ActivityActionState,
  formData: FormData,
): Promise<ActivityActionState> {
  try {
    await requireTechLead();
    const data = parseActivityInput({
      title: formData.get("title"),
      description: formData.get("description"),
      assigneeMemberId: formData.get("assigneeMemberId"),
      startDate: formData.get("startDate"),
      endDate: formData.get("endDate"),
      status: formData.get("status") ?? "PLANNED",
    });

    await prisma.activity.update({
      where: { id: activityId },
      data: {
        title: data.title,
        description: data.description || null,
        assigneeMemberId: data.assigneeMemberId,
        startDate: toDateOnlyUtc(data.startDate),
        endDate: toDateOnlyUtc(data.endDate),
        status: data.status,
      },
    });
  } catch (error) {
    return toActionError(error);
  }

  revalidatePath("/activities");
  redirect("/activities");
}
