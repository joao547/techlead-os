"use server";

import { revalidatePath } from "next/cache";
import { getServerAuthSession } from "@/lib/auth";
import { AuthError, requireRole } from "@/lib/auth-guards";
import { updateAvailabilityRiskDays } from "@/lib/availability-service";
import { DEFAULT_AVAILABILITY_RISK_DAYS } from "@/lib/validators";

export type SettingsActionState = {
  ok: boolean;
  message?: string;
  riskDays?: number;
};

export async function updateAvailabilityRiskDaysAction(
  _prevState: SettingsActionState,
  formData: FormData,
): Promise<SettingsActionState> {
  try {
    const session = await getServerAuthSession();
    const user = requireRole(session, ["TECH_LEAD"]);
    const raw = formData.get("availabilityRiskDays");
    const riskDays = await updateAvailabilityRiskDays(raw, user.id);

    revalidatePath("/admin/settings");
    return { ok: true, message: "Configuração salva com sucesso.", riskDays };
  } catch (error) {
    if (error instanceof AuthError) {
      return { ok: false, message: error.message };
    }
    return {
      ok: false,
      message: "Informe um número inteiro maior ou igual a 0.",
      riskDays: DEFAULT_AVAILABILITY_RISK_DAYS,
    };
  }
}
