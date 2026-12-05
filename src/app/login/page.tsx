import { redirect } from "next/navigation";
import { getServerAuthSession } from "@/lib/auth";
import { LoginForm } from "./login-form";

export default async function LoginPage() {
  const session = await getServerAuthSession();
  if (session?.user) {
    redirect("/");
  }

  return (
    <main>
      <div className="card stack" style={{ maxWidth: 480, margin: "48px auto" }}>
        <div className="stack" style={{ gap: 4 }}>
          <h1 style={{ margin: 0 }}>TechLead OS</h1>
          <p className="muted" style={{ margin: 0 }}>
            Entre para gerenciar pessoas, indisponibilidades e atividades.
          </p>
        </div>
        <LoginForm />
      </div>
    </main>
  );
}
