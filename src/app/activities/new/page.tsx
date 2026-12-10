import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, ClipboardPlus } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { getServerAuthSession } from "@/lib/auth";
import { requireRole } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";
import { createActivityAction } from "../actions";
import { ActivityForm } from "../_components/ActivityForm";

export default async function NewActivityPage() {
  const session = await getServerAuthSession();
  if (!session?.user) redirect("/login");
  try {
    requireRole(session, ["TECH_LEAD"]);
  } catch {
    redirect("/forbidden");
  }

  const teamMembers = await prisma.teamMember.findMany({ orderBy: [{ status: "asc" }, { name: "asc" }] });

  return (
    <AppShell
      title="Nova atividade"
      description="Defina título, responsável, prazo e observalues."
      role={session.user.role}
      userName={session.user.name}
      userEmail={session.user.email}
      actions={<Button asChild variant="outline"><Link href="/activities"><ArrowLeft className="h-4 w-4" />Voltar ao quadro</Link></Button>}
    >
      <div className="mx-auto w-full max-w-5xl">
        <div className="mb-6 flex items-start gap-3">
          <span className="mt-0.5 inline-flex h-9 w-9 items-center justify-center rounded-md bg-surface-container-low border border-outline-variant text-primary">
            <ClipboardPlus className="h-4 w-4" />
          </span>
          <div>
            <p className="font-mono text-[12px] font-medium leading-4 text-on-surface-variant">Cadastro</p>
            <h2 className="font-display text-[24px] font-semibold leading-8 tracking-[-0.25px] text-on-surface">Cadastrar atividade</h2>
            <p className="mt-1 text-[14px] leading-5 text-on-surface-variant">O sistema avisará sobre conflitos de indisponibilidade ações de salvar.</p>
          </div>
        </div>
        <ActivityForm action={createActivityAction} submitLabel="Criar atividade" teamMembers={teamMembers} />
      </div>
    </AppShell>
  );
}
