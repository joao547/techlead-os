import { redirect } from "next/navigation";
import { CalendarClock, KanbanSquare, ShieldCheck, Users } from "lucide-react";
import { getServerAuthSession } from "@/lib/auth";
import { LoginForm } from "./login-form";

export default async function LoginPage() {
  const session = await getServerAuthSession();
  if (session?.user) redirect("/");

  return (
    <main className="min-h-screen bg-surface px-4 py-8 md:px-6 md:py-12">
      <div className="mx-auto grid w-full max-w-6xl overflow-hidden rounded-xl border border-outline-variant bg-surface-container-lowest shadow-[0_1px_2px_rgba(17,24,39,0.04)] lg:grid-cols-[1.1fr_0.9fr]">
        <section className="relative border-b border-outline-variant bg-surface-container-low p-8 md:p-10 lg:border-b-0 lg:border-r">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-primary/[0.05] to-transparent" aria-hidden="true" />
          <div className="relative max-w-xl">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-md bg-primary text-on-primary shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]">
                <KanbanSquare className="h-4 w-4" aria-hidden="true" />
              </span>
              <p className="font-display text-[18px] font-semibold tracking-[-0.1px] text-on-surface">TechLead OS</p>
            </div>

            <p className="mt-8 text-[12px] font-semibold tracking-[0.2px] text-on-surface-variant">Gestão de equipe</p>
            <h1 className="mt-2 font-display text-[30px] font-bold leading-9 tracking-[-0.3px] text-on-surface md:text-[40px] md:leading-[46px] md:tracking-[-0.6px]">
              Visão clara de agenda, time e entregas.
            </h1>
            <p className="mt-4 max-w-lg text-sm leading-6 text-on-surface-variant">
              Cadastre membros, acompanhe o quadro de atividades e identifique conflitos com folgas e férias ações que virem problema.
            </p>

            <div className="mt-10 grid gap-3 sm:grid-cols-3">
              <div className="rounded-lg border border-outline-variant bg-surface-container-lowest p-4">
                <Users className="h-5 w-5 text-primary" aria-hidden="true" />
                <p className="mt-3 text-sm font-semibold text-on-surface">Time</p>
                <p className="mt-1 text-[13px] leading-5 text-on-surface-variant">Membros, funções e status.</p>
              </div>
              <div className="rounded-lg border border-outline-variant bg-surface-container-lowest p-4">
                <CalendarClock className="h-5 w-5 text-primary" aria-hidden="true" />
                <p className="mt-3 text-sm font-semibold text-on-surface">Férias e folgas</p>
                <p className="mt-1 text-[13px] leading-5 text-on-surface-variant">Indisponibilidades centralizadas.</p>
              </div>
              <div className="rounded-lg border border-outline-variant bg-surface-container-lowest p-4">
                <ShieldCheck className="h-5 w-5 text-primary" aria-hidden="true" />
                <p className="mt-3 text-sm font-semibold text-on-surface">Alertas</p>
                <p className="mt-1 text-[13px] leading-5 text-on-surface-variant">Conflitos sinalizados ações de salvar.</p>
              </div>
            </div>

            <div className="mt-8 rounded-lg border border-outline-variant/80 bg-surface-container-lowest/70 px-4 py-3">
              <p className="text-[12px] leading-5 text-on-surface-variant">
                <span className="font-semibold text-on-surface">MVP interno:</span> gestão de pessoas, indisponibilidades e atividades com aviso de conflito não bloqueante.
              </p>
            </div>
          </div>
        </section>

        <section className="flex items-center p-8 md:p-10">
          <div className="w-full max-w-md">
            <div className="mb-6">
              <p className="text-[12px] font-semibold tracking-[0.2px] text-on-surface-variant">Acesso ao painel</p>
              <h2 className="mt-1 font-display text-[24px] font-semibold leading-8 tracking-[-0.25px] text-on-surface">Entrar</h2>
              <p className="mt-1 text-sm text-on-surface-variant">Use sua conta para acessar o TechLead OS.</p>
            </div>
            <LoginForm />
            <p className="mt-6 text-[12px] leading-5 text-on-surface-variant">
              Acesso interno para Tech Leads e desenvolvedores.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
