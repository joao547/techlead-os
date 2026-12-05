import { redirect } from "next/navigation";
import { SignOutButton } from "@/components/sign-out-button";
import { getServerAuthSession } from "@/lib/auth";
import { requireRole } from "@/lib/auth-guards";
import { getAvailabilityRiskDays } from "@/lib/availability-service";
import { AVAILABILITY_RISK_DAYS_KEY } from "@/lib/validators";
import { AvailabilityRiskDaysForm } from "./_components/AvailabilityRiskDaysForm";
import { updateAvailabilityRiskDaysAction } from "./actions";

export default async function AdminSettingsPage() {
  const session = await getServerAuthSession();
  if (!session?.user) redirect("/login");

  try {
    requireRole(session, ["TECH_LEAD"]);
  } catch {
    redirect("/forbidden");
  }

  const riskDays = await getAvailabilityRiskDays();

  return (
    <>
      <header>
        <div className="inner">
          <div>
            <strong>TechLead OS</strong>
            <div className="muted" style={{ fontSize: 13 }}>
              Administração (Tech Lead)
            </div>
          </div>
          <div className="row">
            <span className="badge">{session.user.role}</span>
            <SignOutButton />
          </div>
        </div>
      </header>
      <main className="stack">
        <section className="card stack">
          <h1 style={{ margin: 0 }}>Configurações</h1>
          <p className="muted" style={{ margin: 0 }}>
            Ajuste parâmetros do MVP. Apenas Tech Lead pode alterar.
          </p>
          <p style={{ margin: 0 }}>
            <strong>Chave:</strong> <code>{AVAILABILITY_RISK_DAYS_KEY}</code>
          </p>
          <AvailabilityRiskDaysForm action={updateAvailabilityRiskDaysAction} defaultValue={riskDays} />
        </section>
      </main>
    </>
  );
}
