import Link from "next/link";

export default function ForbiddenPage() {
  return (
    <main>
      <div className="card stack" style={{ maxWidth: 640, margin: "48px auto" }}>
        <h1 style={{ margin: 0 }}>Acesso não autorizado</h1>
        <p className="muted" style={{ margin: 0 }}>
          Seu perfil não possui permissão para acessar esta área.
        </p>
        <div>
          <Link href="/">Voltar para o início</Link>
        </div>
      </div>
    </main>
  );
}
