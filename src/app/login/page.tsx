import { redirect } from "next/navigation";
import { CalendarClock, ShieldCheck, Users } from "lucide-react";
import { getServerAuthSession } from "@/lib/auth";
import { LoginForm } from "./login-form";

export default async function LoginPage() {
  const session = await getServerAuthSession();
  if (session?.user) redirect("/");

  return (
    <main className="min-h-screen px-4 py-8 md:px-6 md:py-12">
      <div className="mx-auto grid w-full max-w-6xl overflow-hidden rounded-3xl border bg-white/90 shadow-sm backdrop-blur lg:grid-cols-[1.1fr_0.9fr]">
        <section className="border-b bg-gradient-to-br from-blue-50 via-white to-slate-50 p-8 md:p-10 lg:border-b-0 lg:border-r">
          <div className="max-w-xl">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-primary">TechLead OS</p>
            <h1 className="mt-4 text-3xl font-semibold tracking-tight text-slate-950 md:text-4xl">
              Gestão do time com visão clara de agenda e entregas.
            </h1>
            <p className="mt-4 text-base leading-7 text-slate-600">
              Cadastre pessoas, acompanhe atividades e evite conflitos com folgas e férias antes que virem problema.
            </p>

            <div className="mt-10 grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border bg-white p-4">
                <Users className="h-5 w-5 text-primary" />
                <p className="mt-3 text-sm font-semibold text-slate-900">Pessoas</p>
                <p className="mt-1 text-sm text-slate-600">Funções e status do time.</p>
              </div>
              <div className="rounded-2xl border bg-white p-4">
                <CalendarClock className="h-5 w-5 text-primary" />
                <p className="mt-3 text-sm font-semibold text-slate-900">Disponibilidade</p>
                <p className="mt-1 text-sm text-slate-600">Folgas e férias centralizadas.</p>
              </div>
              <div className="rounded-2xl border bg-white p-4">
                <ShieldCheck className="h-5 w-5 text-primary" />
                <p className="mt-3 text-sm font-semibold text-slate-900">Alertas</p>
                <p className="mt-1 text-sm text-slate-600">Aviso de conflito antes de salvar.</p>
              </div>
            </div>
          </div>
        </section>

        <section className="flex items-center p-8 md:p-10">
          <div className="w-full max-w-md">
            <div className="mb-6">
              <h2 className="text-2xl font-semibold tracking-tight text-slate-950">Entrar</h2>
              <p className="mt-1 text-sm text-muted-foreground">Use sua conta para acessar o painel.</p>
            </div>
            <LoginForm />
          </div>
        </section>
      </div>
    </main>
  );
}
