import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { getServerAuthSession } from "@/lib/auth";
import { requireRole } from "@/lib/auth-guards";
import { createUserAction } from "../actions";
import { UserForm } from "../_components/UserForm";

export default async function NewUserPage() {
  const session = await getServerAuthSession();
  if (!session?.user) redirect("/login");
  try {
    requireRole(session, ["TECH_LEAD"]);
  } catch {
    redirect("/forbidden");
  }

  return (
    <AppShell
      title="Novo usuário"
      description="Cadastre um novo acesso ao sistema."
      role={session.user.role}
      userName={session.user.name}
      userEmail={session.user.email}
    >
      <UserForm action={createUserAction} submitLabel="Criar usuário" />
    </AppShell>
  );
}
