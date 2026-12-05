import { redirect } from "next/navigation";
import { SignOutButton } from "@/components/sign-out-button";
import { getServerAuthSession } from "@/lib/auth";
import { requireRole } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";
import { AVAILABILITY_RISK_DAYS_KEY, DEFAULT_AVAILABILITY_RISK_DAYS } from "@/lib/validators";

export default async function AdminSettingsPage() {
  const session = await getServerAuthSession();
  if (!session?.user) redirect("/login");

  try {
    requireRole(session, ["TECH_LEAD"]);
  } catch {
    redirect("/forbidden");
  }

  const setting = await prisma.appSetting.findUnique({
    where: { key: AVAILABILITY_RISK_DAYS_KEY },
  });

  const riskDays = setting?.valueInt ?? DEFAULT_AVAILABILITY_RISK_DAYS;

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
          <h1 style={{ margin: 0 }}>Configuração (placeholder)</h1>
          <p className="muted" style={{ margin: 0 }}>
            Esta página valida a proteção por perfil (somente Tech Lead). A edição da configuração será implementada em tarefa futura.
          </p>
          <p style={{ margin: 0 }}>
            <strong>{AVAILABILITY_RISK_DAYS_KEY}:</strong> {riskDays} dia(s)
          </p>
        </section>
      </main>
    </>
  );
}
