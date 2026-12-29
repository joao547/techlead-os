"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ZodError } from "zod";
import { getServerAuthSession } from "@/lib/auth";
import { AuthError, requireRole } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";
import { parseDailyEntryInput, toDateOnlyUtc } from "@/lib/daily";
import { parseTeamContext, withTeamContext } from "@/lib/team-context";

export type DailyActionState = {
  ok: boolean;
  message?: string;
  fieldErrors?: Partial<Record<"teamMemberId" | "date" | "yesterday" | "today" | "impediments" | "notes", string>>;
};

function toActionError(error: unknown): DailyActionState {
  if (error instanceof ZodError) {
    const fieldErrors: DailyActionState["fieldErrors"] = {};
    for (const issue of error.issues) {
      const field = issue.path[0];
      if (
        field === "teamMemberId" ||
        field === "date" ||
        field === "yesterday" ||
        field === "today" ||
        field === "impediments" ||
        field === "notes"
      ) {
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
    return {
      ok: false,
      message: "Já existe uma daily para essa pessoa nesta data.",
      fieldErrors: { date: "Já existe registro para esta pessoa neste dia." },
    };
  }
  return { ok: false, message: "Não foi possível salvar a daily." };
}

async function requireTechLead() {
  const session = await getServerAuthSession();
  requireRole(session, ["TECH_LEAD"]);
  return session;
}

function revalidateDailyPaths() {
  revalidatePath("/daily");
  revalidatePath("/");
}

export async function createDailyEntryAction(
  _prevState: DailyActionState,
  formData: FormData,
): Promise<DailyActionState> {
  try {
    const session = await requireTechLead();
    const data = parseDailyEntryInput({
      teamMemberId: formData.get("teamMemberId"),
      date: formData.get("date"),
      yesterday: formData.get("yesterday"),
      today: formData.get("today"),
      impediments: formData.get("impediments"),
      notes: formData.get("notes"),
    });

    const member = await prisma.teamMember.findUnique({ where: { id: data.teamMemberId }, select: { id: true } });
    if (!member) return { ok: false, message: "Pessoa não encontrada.", fieldErrors: { teamMemberId: "Pessoa inválida." } };

    await prisma.dailyEntry.create({
      data: {
        teamMemberId: data.teamMemberId,
        date: toDateOnlyUtc(data.date),
        yesterday: data.yesterday,
        today: data.today,
        impediments: data.impediments || null,
        notes: data.notes || null,
        createdByUserId: session?.user.id ?? null,
        updatedByUserId: session?.user.id ?? null,
      },
    });
  } catch (error) {
    return toActionError(error);
  }

  const teamContext = parseTeamContext(formData.get("teamId"));
  revalidateDailyPaths();
  redirect(withTeamContext("/daily", teamContext));
}

export async function updateDailyEntryAction(
  dailyEntryId: string,
  _prevState: DailyActionState,
  formData: FormData,
): Promise<DailyActionState> {
  try {
    const session = await requireTechLead();
    const data = parseDailyEntryInput({
      teamMemberId: formData.get("teamMemberId"),
      date: formData.get("date"),
      yesterday: formData.get("yesterday"),
      today: formData.get("today"),
      impediments: formData.get("impediments"),
      notes: formData.get("notes"),
    });

    const member = await prisma.teamMember.findUnique({ where: { id: data.teamMemberId }, select: { id: true } });
    if (!member) return { ok: false, message: "Pessoa não encontrada.", fieldErrors: { teamMemberId: "Pessoa inválida." } };

    await prisma.dailyEntry.update({
      where: { id: dailyEntryId },
      data: {
        teamMemberId: data.teamMemberId,
        date: toDateOnlyUtc(data.date),
        yesterday: data.yesterday,
        today: data.today,
        impediments: data.impediments || null,
        notes: data.notes || null,
        updatedByUserId: session?.user.id ?? null,
      },
    });
  } catch (error) {
    return toActionError(error);
  }

  const teamContext = parseTeamContext(formData.get("teamId"));
  revalidateDailyPaths();
  redirect(withTeamContext("/daily", teamContext));
}
