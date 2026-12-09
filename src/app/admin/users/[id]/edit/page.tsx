import { notFound, redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { getServerAuthSession } from "@/lib/auth";
import { requireRole } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";
import { updateUserAction } from "../../actions";
import { UserForm } from "../../_components/UserForm";

type Props = { params: Promise<{ id: string }> };

export default async function EditUserPage({ params }: Props) {
  const session = await getServerAuthSession();
  if (!session?.user) redirect("/login");
  try {
    requireRole(session, ["TECH_LEAD"]);
  } catch {
    redirect("/forbidden");
  }

  const { id } = await params;
  const user = await prisma.user.findUnique({
    where: { id },
    select: { id: true, name: true, email: true, role: true, isActive: true },
  });
  if (!user) notFound();

  const action = updateUserAction.bind(null, user.id);

  return (
    <AppShell
      title="Editar usuário"
      description="Atualize perfil, status ou redefina a senha de acesso."
      role={session.user.role}
      userName={session.user.name}
      userEmail={session.user.email}
    >
      <UserForm
        action={action}
        submitLabel="Salvar alterações"
        isEdit
        defaultVações={{ name: user.name, email: user.email, role: user.role, isActive: user.isActive }}
      />
    </AppShell>
  );
}
