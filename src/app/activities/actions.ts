"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ZodError } from "zod";
import { getServerAuthSession } from "@/lib/auth";
import { AuthError, requireRole } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";
import { parseActivityInput, toDateOnlyUtc, ACTIVITY_STATUSES, type ActivityStatusValue } from "@/lib/activities";
import { evaluateActivityAssignmentConflicts } from "@/lib/availability-service";
import type { AvailabilityWarning } from "@/lib/availability-conflicts";
import { shouldReturnAvailabilityWarnings } from "@/lib/activity-warning-flow";
import { parseTeamContext, withTeamContext } from "@/lib/team-context";

export type ActivityActionState = {
  ok: boolean;
  message?: string;
  fieldErrors?: Partial<
    Record<"title" | "description" | "assigneeMemberId" | "startDate" | "endDate" | "status", string>
  >;
  warnings?: AvailabilityWarning[];
  riskDays?: number;
  submittedValues?: {
    title: string;
    description: string;
    assigneeMemberId: string;
    startDate: string;
    endDate: string;
    status: "PLANNED" | "IN_PROGRESS" | "BLOCKED" | "DONE";
  };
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

function getSubmittedValues(data: ReturnType<typeof parseActivityInput>) {
  return {
    title: data.title,
    description: data.description ?? "",
    assigneeMemberId: data.assigneeMemberId,
    startDate: data.startDate,
    endDate: data.endDate,
    status: data.status,
  };
}

async function maybeReturnConflictWarnings(
  data: ReturnType<typeof parseActivityInput>,
  formData: FormData,
  activityId?: string,
): Promise<ActivityActionState | null> {
  const confirmed = formData.get("confirmWarnings") === "true";

  const result = await evaluateActivityAssignmentConflicts({
    assigneeMemberId: data.assigneeMemberId,
    activityStartDate: data.startDate,
    activityEndDate: data.endDate,
    activityId,
  });

  if (!shouldReturnAvailabilityWarnings(result.hasWarnings, confirmed)) return null;

  return {
    ok: false,
    message:
      "Foram encontrados alertas de indisponibilidade. Revise os avisos ou confirme para salvar mesmo assim.",
    warnings: result.warnings,
    riskDays: result.riskDays,
    submittedValues: getSubmittedValues(data),
  };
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

    const warningState = await maybeReturnConflictWarnings(data, formData);
    if (warningState) return warningState;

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

  const teamContext = parseTeamContext(formData.get("teamId"));
  revalidatePath("/activities");
  redirect(withTeamContext("/activities", teamContext));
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

    const warningState = await maybeReturnConflictWarnings(data, formData, activityId);
    if (warningState) return warningState;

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

  const teamContext = parseTeamContext(formData.get("teamId"));
  revalidatePath("/activities");
  redirect(withTeamContext("/activities", teamContext));
}

export async function updateActivityStatusAction(input: {
  activityId: string;
  status: ActivityStatusValue;
}): Promise<{ ok: boolean; message?: string }> {
  try {
    await requireTechLead();
    if (!ACTIVITY_STATUSES.includes(input.status)) {
      return { ok: false, message: "Status inválido." };
    }
    await prisma.activity.update({
      where: { id: input.activityId },
      data: { status: input.status },
    });
    revalidatePath("/activities");
    revalidatePath("/");
    return { ok: true };
  } catch (error) {
    if (error instanceof AuthError) return { ok: false, message: error.message };
    return { ok: false, message: "Não foi possível mover a atividade." };
  }
}

export type AssignmentPreviewInput = {
  activityId: string;
  assigneeMemberId: string;
  startDate: string;
  endDate: string;
};

export type AssignmentActionState = {
  ok: boolean;
  message?: string;
  fieldErrors?: Partial<Record<"assigneeMemberId" | "startDate" | "endDate", string>>;
  warnings?: AvailabilityWarning[];
  riskDays?: number;
  requiresConfirmation?: boolean;
};

function parseAssignmentInput(input: AssignmentPreviewInput) {
  const parsed = parseActivityInput({
    title: "x",
    description: "",
    assigneeMemberId: input.assigneeMemberId,
    startDate: input.startDate,
    endDate: input.endDate,
    status: "PLANNED",
  });
  return {
    assigneeMemberId: parsed.assigneeMemberId,
    startDate: parsed.startDate,
    endDate: parsed.endDate,
  };
}

function toAssignmentError(error: unknown): AssignmentActionState {
  if (error instanceof ZodError) {
    const fieldErrors: AssignmentActionState["fieldErrors"] = {};
    for (const issue of error.issues) {
      const field = issue.path[0];
      if (field === "assigneeMemberId" || field === "startDate" || field === "endDate") {
        fieldErrors[field] = issue.message;
      }
    }
    return { ok: false, message: "Revise os campos informados.", fieldErrors };
  }
  if (error instanceof AuthError) {
    return { ok: false, message: error.message };
  }
  return { ok: false, message: "Não foi possível salvar a atribuição." };
}

export async function previewActivityAssignmentConflictsAction(
  input: AssignmentPreviewInput,
): Promise<AssignmentActionState> {
  try {
    await requireTechLead();
    const data = parseAssignmentInput(input);

    const result = await evaluateActivityAssignmentConflicts({
      assigneeMemberId: data.assigneeMemberId,
      activityStartDate: data.startDate,
      activityEndDate: data.endDate,
      activityId: input.activityId,
    });

    return {
      ok: true,
      warnings: result.warnings,
      riskDays: result.riskDays,
      requiresConfirmation: result.hasWarnings,
    };
  } catch (error) {
    return toAssignmentError(error);
  }
}

export async function assignActivityAction(
  input: AssignmentPreviewInput & { confirmWarnings?: boolean },
): Promise<AssignmentActionState> {
  try {
    await requireTechLead();
    const data = parseAssignmentInput(input);

    const result = await evaluateActivityAssignmentConflicts({
      assigneeMemberId: data.assigneeMemberId,
      activityStartDate: data.startDate,
      activityEndDate: data.endDate,
      activityId: input.activityId,
    });

    if (shouldReturnAvailabilityWarnings(result.hasWarnings, input.confirmWarnings === true)) {
      return {
        ok: false,
        message:
          "Foram encontrados alertas de indisponibilidade. Revise os avisos ou confirme para atribuir mesmo assim.",
        warnings: result.warnings,
        riskDays: result.riskDays,
        requiresConfirmation: true,
      };
    }

    await prisma.activity.update({
      where: { id: input.activityId },
      data: {
        assigneeMemberId: data.assigneeMemberId,
        startDate: toDateOnlyUtc(data.startDate),
        endDate: toDateOnlyUtc(data.endDate),
      },
    });

    revalidatePath("/activities");
    revalidatePath("/");
    revalidatePath(`/activities/${input.activityId}`);
    return { ok: true };
  } catch (error) {
    return toAssignmentError(error);
  }
}
